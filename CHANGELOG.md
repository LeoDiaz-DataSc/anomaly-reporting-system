# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-05-10

### Added
- **ISO Documentation**: Integración de estándares corporativos (ISO 27001, ISO 9001) para alineación del portafolio.

### Changed
- **Sanitización de Entorno**: Eliminación de URLs de producción estáticas (`cfedis.space`) e implementación de lógica de detección de ambiente y variables de entorno para API endpoints.
- Optimización de colores corporativos.

### Security
- Manejo protegido de credenciales de Base de Datos vía `getenv()` en PHP.
