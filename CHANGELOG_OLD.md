![Logo](admin/teslafi.png)

# ioBroker.teslafi

## Versions

![Beta](https://img.shields.io/npm/v/iobroker.teslafi.svg?color=red&label=beta)
![Stable](https://iobroker.live/badges/teslafi-stable.svg)
![Installed](https://iobroker.live/badges/teslafi-installed.svg)

[![NPM](https://nodei.co/npm/iobroker.teslafi.png?downloads=true)](https://nodei.co/npm/iobroker.teslafi/)

# ioBroker TeslaFi Adapter – Seamless Tesla Data Integration for Your Smart Home

The TeslaFi adapter enables effortless integration of vehicle data from your TeslaFi account into the ioBroker system. Leverage this data to enhance your Tesla experience and optimize home automation workflows.

## Changelog - OLD CHANGES
## 3.0.3 (2026-07-05)

- (HombachC) removed unneeded test devDependencies (chai, sinon-chai, proxyquire) and switched tests to Node.js assert
- (HombachC) updated axios

## 3.0.2 (2026-06-19)

- (HombachC) fixed warnings by adapter checker

## 3.0.1 (2026-06-05)

- (HombachC) upgraded TypeScript to 6.x
- (HombachC) fixed warnings by adapter checker
- (HombachC) updated dependencies

## 3.0.0 (2026-05-05)

- (copilot) BREAKING: adapter requires node.js >= 22 now

## 2.0.7 (2026-04-12)

- (HombachC) switch to ES2023 code
- (HombachC) fix vulnerability in axios

## 2.0.6 (2026-02-27)

- (HombachC) admin 7.6.20 needed by adapter checker
- (HombachC) update axios

## 2.0.5 (2026-01-01)

- (HombachC) optimize dependabot config (#209)
- (HombachC) year 2026 changes
- (HombachC) update axios

## 2.0.4 (2025-10-22)

- (HombachC) upgrade NPM deployment system

## 2.0.3 (2025-09-27)

- (HombachC) remove allowInit (#181)
- (HombachC) fix schema URL for jsonConfig (#181)
- (HombachC) update chai system

## 2.0.2 (2025-08-24)

- (HombachC) admin 7.6.17 recommended by ioBroker (#166)
- (HombachC) bumb adapter-core to 3.3.2 (#166)
- (HombachC) fix vulnerability

## 2.0.1 (2025-06-08)

- (HombachC) add node.js 24 tests (#144)

## 2.0.0 (2025-05-04)

- (HombachC) BREAKING: Dropped support for Node.js 18 (#135)
- (HombachC) BREAKING: Dropped support for js-controller 5 (#135)

## 1.5.0 (2025-04-14)

- (HombachC) add set HVAC temperature (#121)
- (HombachC) acknowledge commands after sending to TeslaFi
- (HombachC) add commands count state (#127)
- (HombachC) add set seat heater commands (#121)

## 1.4.0 (2025-03-31)

- (HombachC) add charge limit commands (#121)
- (HombachC) add statevalue range to projectUtils

## 1.3.0 (2025-03-30)

- (HombachC) add stop HVAC command (#121)
- (HombachC) add start/stop charging command (#121)

## 1.2.2 (2025-03-11)

- (HombachC) fix "Invalid time value" error (#115)
- (HombachC) fix vulnerability in axios <1.8.2

## 1.2.1 (2025-03-06)

- (HombachC) bump dependencies

## 1.2.0 (2025-02-23)

- (HombachC) change to admin 7.4.10 as recommended by ioBroker (#102)

## 1.1.2 (2025-02-22)

- (HombachC) added @alcalzone/release-script (#97)
- (HombachC) bump @iobroker/adapter-dev to 1.4.0 (#104)
- (HombachC) fix error in config (#106)

## 1.1.1 (2025-02-01)

- (HombachC) fix deletion of newversion (#93)

## 1.1.0 (2025-01-23)

- (HombachC) deprecated object calls removed
- (HombachC) add start HVAC command and commands tab (#36)

## 1.0.1 (2025-01-11)

- (HombachC) year 2025 changes
- (HombachC) code optimizations
- (HombachC) bump typescript

## 1.0.0 (2024-12-25)

- (HombachC) set version to 1.0 for stable release
- (HombachC) add newVersionStatus (#80)
- (HombachC) add configurable poll timeout

## 0.4.6 (2024-12-21)

- (HombachC) fix chai-as-promised
- (HombachC) enrich documentation

## 0.4.5 (2024-12-11)

- (HombachC) change some state roles

## 0.4.4 (2024-12-10)

- (HombachC) add roles to projectUtils

## 0.4.3 (2024-12-09)

- (HombachC) use of ioBroker.setInterval

## 0.4.2 (2024-12-06)

- (HombachC) intruduce i18n for translations (#41)

## 0.4.1 (2024-11-28)

- (HombachC) intruduce 'iobroker/eslint-config' (#67)
- (HombachC) add axios timeout
- (HombachC) optimized code stability
- (HombachC) remove message handler

## 0.4.0 (2024-11-10)

- (HombachC) implement managed charging time (#29)
- (HombachC) implement battery range
- (HombachC) fixed errors in 'time to finish charge'
- (HombachC) changed min update interval to 10 sec

## 0.3.0 (2024-11-08)

- (HombachC) implement string for time to finish charge (#42)
- (HombachC) reorganize data in folders (#43)
- (HombachC) show 3rd row seat heater only if 3rd row is available (#40)
- (HombachC) implement 'charging_state' (#37)

## 0.2.1 (2024-11-08)

- (HombachC) change 'time_to_full_charge' type to number (#38)
- (HombachC) total rework of vehicle data parser
- (HombachC) set speed to 0 if null in API data (#39)

## 0.2.0 (2024-11-07)

- (HombachC) implement raw data state (#26)
- (HombachC) implement charger_phases (#28)
- (HombachC) implement driver_temp_setting (#31)
- (HombachC) implement seat and steeringwheel heater states (#30)

## 0.1.5 (2024-11-06)

- (HombachC) harmonize project tools
- (HombachC) removed doubled texts in state names

## 0.1.4 (2024-11-01)

- (HombachC) fix conversion error

## 0.1.3 (2024-10-30)

- (HombachC) fix typo in error text
- (HombachC) optimize responsive design

## 0.1.2 (2024-10-28)

- (HombachC) introduce to ioBroker latest repo

## 0.1.1 (2024-10-26)

- (HombachC) fix npm error

## 0.1.0 (2024-10-26)

- (HombachC) first working version

## 0.0.1 (2024-10-24)

- (HombachC) initial release
