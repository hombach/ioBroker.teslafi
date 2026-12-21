import { strict as assert } from "node:assert";
import type * as utils from "@iobroker/adapter-core";
import { TeslaFiAPICaller } from "./teslafiAPICaller";

describe("TeslaFiAPICaller poll overlap guard", () => {
	let caller: TeslaFiAPICaller;
	let debugLogs: string[];
	let calls: string[];
	let pending: { resolve: (v: boolean) => void; reject: (e: Error) => void }[];

	beforeEach(() => {
		debugLogs = [];
		calls = [];
		pending = [];
		const adapter = {
			config: { TeslaFiAPIToken: "t", UpdateTimeout: 5000, geofences: [] },
			log: { debug: (m: string) => debugLogs.push(m), info: () => {}, warn: () => {}, error: () => {} },
		} as unknown as utils.AdapterInstance;
		caller = new TeslaFiAPICaller(adapter);
		caller.ReadTeslaFi = (command = ""): Promise<boolean> => {
			calls.push(command);
			return new Promise<boolean>((resolve, reject) => pending.push({ resolve, reject }));
		};
	});

	it("skips overlapping ticks while a poll is in flight", async () => {
		const first = caller.PollIfIdle();
		assert.equal(caller.isPollInFlight, true);
		assert.equal(await caller.PollIfIdle(), null);
		assert.equal(await caller.PollIfIdle(), null);
		assert.deepEqual(calls, [""]);
		assert.equal(debugLogs.filter(m => m.includes("still in flight")).length, 2);
		pending[0].resolve(true);
		assert.equal(await first, true);
		assert.equal(caller.isPollInFlight, false);
	});

	it("runs the next tick normally after the poll resolved", async () => {
		const first = caller.PollIfIdle();
		pending[0].resolve(false);
		assert.equal(await first, false);
		const second = caller.PollIfIdle();
		assert.deepEqual(calls, ["", ""]);
		pending[1].resolve(true);
		assert.equal(await second, true);
	});

	it("resets the flag in finally when the poll rejects", async () => {
		const first = caller.PollIfIdle();
		pending[0].reject(new Error("boom"));
		await assert.rejects(first, /boom/);
		assert.equal(caller.isPollInFlight, false);
		const second = caller.PollIfIdle();
		assert.deepEqual(calls, ["", ""]);
		pending[1].resolve(true);
		assert.equal(await second, true);
	});

	it("does not block car commands while a regular poll is in flight", async () => {
		const poll = caller.PollIfIdle();
		const cmd = caller.ReadTeslaFi("charge_start");
		assert.deepEqual(calls, ["", "charge_start"]);
		pending[1].resolve(true);
		assert.equal(await cmd, true);
		assert.equal(caller.isPollInFlight, true);
		pending[0].resolve(true);
		await poll;
	});

	it("resetPollInFlight clears the flag (adapter unload)", () => {
		void caller.PollIfIdle();
		caller.resetPollInFlight();
		assert.equal(caller.isPollInFlight, false);
	});
});
