# Cancha Control

Sistema SaaS para gestionar reservas y cobros de canchas deportivas de vóley y futsal.

## Prototipo

El prototipo incluye una página pública para consultar disponibilidad y un panel privado de demostración para dueño y encargado.

- Reservas web y manuales.
- Estados de reserva.
- Validación simulada de comprobantes de Yape.
- Registro de pagos en efectivo.
- Ampliación de turnos.
- PWA con manifest y service worker.

## Arquitectura prevista

La versión productiva usará DDD con un monolito modular. Los contextos serán identidad y acceso, catálogo del local, reservas, pagos, operación, notificaciones y SaaS.

El prototipo actual usa datos locales del navegador. La siguiente etapa conectará autenticación, base de datos, almacenamiento privado, permisos por local, push real y correo.

## Ejecutar localmente

Sirve la carpeta `dist/` con cualquier servidor HTTP estático. Por ejemplo:

```powershell
python -m http.server 4173 --directory dist
```

Luego abre `http://localhost:4173`.

## Documentación

Consulta [docs/alcance-mvp.md](docs/alcance-mvp.md) para el alcance, las historias de usuario, las reglas y la arquitectura DDD.
