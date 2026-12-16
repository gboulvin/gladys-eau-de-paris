# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

### Added

- Eau de Paris integration: one water meter device per contract of the customer account, with the meter index and the consumption since the previous reading (liters).
- Scene trigger `new_reading`, scene action `refresh_reading`, dashboard widget `water_status`, and a "Test the connection" button.
- Documentation and manifest texts in English, French, German and Spanish; cover image.

### Changed

- The Gladys SDK is at its latest version (0.16.1, unchanged).

### Removed

- The demonstration devices, the Open-Meteo example and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-eau-de-paris/commits/main
