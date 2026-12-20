import { strict as assert } from "node:assert";
import type * as utils from "@iobroker/adapter-core";
import { TeslaFiAPICaller, calculateEndTimeFromNow, convertUnixToLocalTime, formatLocalDateTime } from "./teslafiAPICaller";

const TEST_TOKEN = "dummy-test-token";

interface MockFetchResponse {
	ok: boolean;
	status: number;
	statusText: string;
	text: () => Promise<string>;
}

describe("TeslaFiAPICaller", () => {
	let originalFetch: typeof globalThis.fetch;
	let fetchHandler: (url: string, init?: RequestInit) => Promise<MockFetchResponse>;
	let requestedUrls: string[];
	let requestedSignals: (AbortSignal | null | undefined)[];
	let responseData: string;
	let caller: TeslaFiAPICaller;
	let states: Map<string, unknown>;
	let debugLogs: string[];
	let warnLogs: string[];
	let errorLogs: string[];

	beforeEach(() => {
		originalFetch = globalThis.fetch;
		responseData = JSON.stringify({ display_name: "Test car", time_to_full_charge: null });
		requestedUrls = [];
		requestedSignals = [];
		states = new Map();
		debugLogs = [];
		warnLogs = [];
		errorLogs = [];

		fetchHandler = () =>
			Promise.resolve({
				ok: true,
				status: 200,
				statusText: "OK",
				text: () => Promise.resolve(responseData),
			});

		globalThis.fetch = (input: string | URL | Request, init?: RequestInit) => {
			const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
			requestedUrls.push(url);
			requestedSignals.push(init?.signal);
			return fetchHandler(url, init) as unknown as Promise<Response>;
		};

		const adapter = {
			config: { TeslaFiAPIToken: TEST_TOKEN, UpdateTimeout: 5000, geofences: [] },
			log: {
				debug: (message: string) => debugLogs.push(message),
				info: () => {},
				warn: (message: string) => warnLogs.push(message),
				error: (message: string) => errorLogs.push(message),
			},
			setObjectNotExistsAsync: async () => {},
			extendObject: async () => {},
			setState: (id: string, state: { val: unknown }) => {
				states.set(id, state.val);
				return Promise.resolve();
			},
		} as unknown as utils.AdapterInstance;
		caller = new TeslaFiAPICaller(adapter);
	});

	afterEach(() => {
		globalThis.fetch = originalFetch;
	});

	describe("optional encoding", () => {
		for (const useEncoding of [true, false, undefined]) {
			it(`uses the expected data URL with UseEncoding=${useEncoding}`, async () => {
				if (useEncoding !== undefined) {
					caller.adapter.config.UseEncoding = useEncoding;
				}
				assert.equal(await caller.ReadTeslaFi(), true, errorLogs.join("; "));
				assert.deepEqual(requestedUrls, [`https://www.teslafi.com/feed.php?token=${TEST_TOKEN}&command=${useEncoding === true ? "&encoding=1" : ""}`]);
				assert.deepEqual(errorLogs, []);
			});

			it(`leaves command parameters unchanged with UseEncoding=${useEncoding}`, async () => {
				if (useEncoding !== undefined) {
					caller.adapter.config.UseEncoding = useEncoding;
				}
				responseData = JSON.stringify({ response: { result: true, reason: "" }, time_to_full_charge: null });
				assert.equal(await caller.ReadTeslaFi("set_charge_limit&charge_limit_soc=80"), true, errorLogs.join("; "));
				assert.deepEqual(requestedUrls, [`https://www.teslafi.com/feed.php?token=${TEST_TOKEN}&command=set_charge_limit&charge_limit_soc=80`]);
				assert.deepEqual(errorLogs, []);
			});
		}

		for (const useEncoding of [true, false]) {
			for (const escaped of [false, true]) {
				it(`preserves raw JSON and special characters (encoding=${useEncoding}, escaped=${escaped})`, async () => {
					caller.adapter.config.UseEncoding = useEncoding;
					const name = 'Grüße ÄÖÜ äöü ß 🚗 "Tesla" & <car> %20 + \\';
					const raw = JSON.stringify({ display_name: name, time_to_full_charge: null });
					responseData = escaped ? raw.replace(/[\u0080-\uffff]/g, character => `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`) : raw;
					assert.equal(await caller.ReadTeslaFi(), true, errorLogs.join("; "));
					assert.equal(states.get("vehicle-data.rawJSON"), responseData);
					assert.equal(states.get("vehicle-data.display_name"), name);
					assert.deepEqual(errorLogs, []);
				});
			}
		}
	});

	describe("native fetch handling and logging", () => {
		it("passes an AbortSignal timeout and never logs the API token", async () => {
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(requestedSignals.length, 1);
			assert.ok(requestedSignals[0] instanceof AbortSignal);
			const allLogs = [...debugLogs, ...warnLogs, ...errorLogs].join("\n");
			assert.ok(!allLogs.includes(TEST_TOKEN), "API token must not appear in logs");
		});

		it("returns false and logs HTTP error on non-2xx responses", async () => {
			fetchHandler = () =>
				Promise.resolve({
					ok: false,
					status: 503,
					statusText: "Service Unavailable",
					text: () => Promise.resolve("down"),
				});
			assert.equal(await caller.ReadTeslaFi(), false);
			assert.equal(errorLogs.length, 1);
			assert.match(errorLogs[0], /HTTP 503 Service Unavailable/);
			assert.ok(!errorLogs[0].includes(TEST_TOKEN));
		});

		it("returns false on empty response body", async () => {
			responseData = "";
			assert.equal(await caller.ReadTeslaFi(), false);
			assert.equal(errorLogs.length, 1);
			assert.match(errorLogs[0], /Empty answer from TeslaFi/);
		});

		it("returns false on invalid JSON", async () => {
			responseData = "{not-json";
			assert.equal(await caller.ReadTeslaFi(), false);
			assert.equal(errorLogs.length, 1);
		});

		it("returns false and logs timeout errors", async () => {
			fetchHandler = () => Promise.reject(new DOMException("The operation was aborted due to timeout", "TimeoutError"));
			assert.equal(await caller.ReadTeslaFi(), false);
			assert.equal(errorLogs.length, 1);
			assert.match(errorLogs[0], /timeout/i);
		});

		it("returns false and includes cause code on network errors", async () => {
			fetchHandler = () => {
				const err = new TypeError("fetch failed") as TypeError & { cause?: { code: string } };
				err.cause = { code: "ECONNREFUSED" };
				return Promise.reject(err);
			};
			assert.equal(await caller.ReadTeslaFi(), false);
			assert.equal(errorLogs.length, 1);
			assert.match(errorLogs[0], /fetch failed \(ECONNREFUSED\)/);
		});
	});

	describe("lastRawJson short-circuit", () => {
		let originalJsonParse: typeof JSON.parse;
		let parseCount: number;

		beforeEach(() => {
			originalJsonParse = JSON.parse;
			parseCount = 0;
			JSON.parse = ((...args: Parameters<typeof JSON.parse>) => {
				parseCount += 1;
				return originalJsonParse(...args);
			}) as typeof JSON.parse;
		});

		afterEach(() => {
			JSON.parse = originalJsonParse;
		});

		it("skips JSON.parse and state updates when raw payload is unchanged", async () => {
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 1);

			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 1, "unchanged raw JSON should skip JSON.parse");
			assert.ok(debugLogs.some(msg => msg.includes("unchanged")));

			responseData = JSON.stringify({ display_name: "Updated car", time_to_full_charge: null });
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 2, "changed raw JSON should be parsed again");
			assert.equal(states.get("vehicle-data.display_name"), "Updated car");
		});

		it("resets cache after a failed poll so the next identical payload is processed", async () => {
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 1);

			// Simulate transient HTTP failure
			const okHandler = fetchHandler;
			fetchHandler = () =>
				Promise.resolve({
					ok: false,
					status: 500,
					statusText: "Internal Server Error",
					text: () => Promise.resolve(""),
				});
			assert.equal(await caller.ReadTeslaFi(), false);

			// Next poll returns the exact same payload as before the error -> must re-parse
			fetchHandler = okHandler;
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 2);
		});

		it("resets cache after an unauthorized response", async () => {
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 1);

			const originalPayload = responseData;
			responseData = JSON.stringify({ response: { result: "unauthorized" } });
			assert.equal(await caller.ReadTeslaFi(), false);
			assert.equal(parseCount, 2);

			responseData = originalPayload;
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 3);
		});

		it("resets cache when resetPollCache() is called", async () => {
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 1);

			caller.resetPollCache();
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 2);
		});

		it("never short-circuits command calls and invalidates cache for the next regular poll", async () => {
			const vehiclePayload = responseData;
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 1);

			responseData = JSON.stringify({ response: { result: true, reason: "" }, time_to_full_charge: null });
			assert.equal(await caller.ReadTeslaFi("charge_start"), true);
			assert.equal(parseCount, 2);
			assert.equal(await caller.ReadTeslaFi("charge_start"), true);
			assert.equal(parseCount, 3, "identical command responses must not short-circuit");

			// Next regular poll with the earlier vehicle payload must re-apply states
			responseData = vehiclePayload;
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 4);
			assert.equal(states.get("vehicle-data.rawJSON"), vehiclePayload);
		});

		it("still evaluates geofences on unchanged raw JSON polls (e.g. debouncePolls)", async () => {
			caller.adapter.config.geofences = [
				{
					location: "Home",
					minAwayMinutes: 0,
					requireMotion: false,
					minSpeedKmh: 0,
					debouncePolls: 2,
				},
			];

			// First poll (firstRun): car is away
			responseData = JSON.stringify({ location: "Work", speed: "0", time_to_full_charge: null });
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(states.get("geofence.Home.present"), false);
			assert.equal(states.get("geofence.Home.enter"), false);

			// Second poll: car arrives at Home (enterCount=1, debouncePolls=2 -> not yet present)
			responseData = JSON.stringify({ location: "Home", speed: "0", time_to_full_charge: null });
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 2);
			assert.equal(states.get("geofence.Home.present"), false);
			assert.equal(states.get("geofence.Home.enter"), false);

			// Third poll: identical raw JSON -> JSON.parse skipped, but geofence debounce reaches 2 and fires enter
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 2, "JSON.parse should still be skipped");
			assert.equal(states.get("geofence.Home.present"), true);
			assert.equal(states.get("geofence.Home.enter"), true);

			// Fourth poll: identical raw JSON -> enter pulse resets to false
			assert.equal(await caller.ReadTeslaFi(), true);
			assert.equal(parseCount, 2);
			assert.equal(states.get("geofence.Home.enter"), false);
		});
	});
});

describe("native Date formatting helpers", () => {
	it("formatLocalDateTime pads all date and time components", () => {
		const date = new Date(2026, 0, 5, 7, 8, 9);
		assert.equal(formatLocalDateTime(date), "05.01.2026 07:08:09");
	});

	it("formatLocalDateTime throws RangeError on invalid dates", () => {
		assert.throws(() => formatLocalDateTime(new Date(Number.NaN)), RangeError);
	});

	it("convertUnixToLocalTime matches local Date components", () => {
		const unix = 1731031200;
		const expectedDate = new Date(unix * 1000);
		assert.equal(convertUnixToLocalTime(unix), formatLocalDateTime(expectedDate));
		assert.throws(() => convertUnixToLocalTime(Number.NaN), RangeError);
	});

	it("calculateEndTimeFromNow adds fractional hours accurately", () => {
		const base = new Date(2026, 11, 20, 21, 15, 30);
		assert.equal(calculateEndTimeFromNow(1.5, base), "20.12.2026 22:45:30");
		assert.equal(calculateEndTimeFromNow(3, base), "21.12.2026 00:15:30");
		assert.throws(() => calculateEndTimeFromNow(Number.NaN, base), RangeError);
	});
});
