import { strict as assert } from "node:assert";
import * as fs from "node:fs";
import * as path from "node:path";
import type * as utils from "@iobroker/adapter-core";
import { TeslaFiAPICaller } from "./teslafiAPICaller";

interface RecordedObject {
	id: string;
	obj: { type?: string; common?: { role?: string; name?: string } };
}

const PARENT_CHANNELS = ["commands", "vehicle-data", "vehicle-state", "battery-state", "thermal-state"];

function readIoPackage(): { instanceObjects: { _id: string; type: string; common?: { name?: string } }[] } {
	return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "io-package.json"), "utf8"));
}

describe("parent channels (ioBroker Admin health check missingParents)", () => {
	it("defines the five parent channels as instanceObjects, like the info channel", () => {
		const ioPackage = readIoPackage();
		const info = ioPackage.instanceObjects.find(o => o._id === "info");
		assert.equal(info?.type, "channel");
		for (const id of PARENT_CHANNELS) {
			const matches = ioPackage.instanceObjects.filter(o => o._id === id);
			assert.equal(matches.length, 1, `${id} is defined exactly once`);
			assert.equal(matches[0].type, "channel", `${id} is a channel`);
			assert.ok(matches[0].common?.name, `${id} has a name`);
		}
	});

	it("keeps the existing info instanceObjects", () => {
		const ids = readIoPackage().instanceObjects.map(o => o._id);
		for (const id of ["info", "info.connection", "info.LastSentryLogDay"]) {
			assert.ok(ids.includes(id), `${id} still defined`);
		}
	});
});

describe("commands.Stop-HVAC role", () => {
	let created: RecordedObject[];
	let extended: RecordedObject[];

	function createCaller(useCarCommands: boolean): TeslaFiAPICaller {
		const adapter = {
			config: { TeslaFiAPIToken: "dummy-test-token", UseCarCommands: useCarCommands, geofences: [] },
			log: { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} },
			setObjectNotExistsAsync: (id: string, obj: RecordedObject["obj"]) => {
				created.push({ id, obj });
				return Promise.resolve();
			},
			extendObject: (id: string, obj: RecordedObject["obj"]) => {
				extended.push({ id, obj });
				return Promise.resolve();
			},
			getStateAsync: () => Promise.resolve(null),
			setState: () => Promise.resolve(),
			subscribeStates: () => {},
		} as unknown as utils.AdapterInstance;
		return new TeslaFiAPICaller(adapter);
	}

	beforeEach(() => {
		created = [];
		extended = [];
	});

	it("creates commands.Stop-HVAC with role button.stop and merges it into existing objects", async () => {
		createCaller(true).SetupCommandStates();
		await new Promise(resolve => setImmediate(resolve));

		const stop = extended.find(o => o.id === "commands.Stop-HVAC");
		assert.ok(stop, "Stop-HVAC is written with extendObject (forceMode) so existing installations get the new role");
		assert.equal(stop.obj.type, "state");
		assert.equal(stop.obj.common?.role, "button.stop");
		assert.ok(!created.some(o => o.id === "commands.Stop-HVAC"), "Stop-HVAC is not created with setObjectNotExistsAsync");
	});

	it("leaves the other command buttons on button.start", async () => {
		createCaller(true).SetupCommandStates();
		await new Promise(resolve => setImmediate(resolve));

		for (const id of ["commands.Start-HVAC", "commands.Start-Charging", "commands.Stop-Charging"]) {
			const obj = created.find(o => o.id === id);
			assert.ok(obj, `${id} is created`);
			assert.equal(obj.obj.common?.role, "button.start", `${id} keeps button.start`);
		}
	});

	it("does not touch command states when car commands are disabled", async () => {
		createCaller(false).SetupCommandStates();
		await new Promise(resolve => setImmediate(resolve));

		assert.equal(created.length + extended.length, 0);
	});
});
