# Alcance del MVP

## Objetivo

Permitir que un local publique sus horarios de vóley y futsal, reciba reservas, valide comprobantes de Yape y gestione cobros y ampliaciones desde una sola agenda.

## Actores

- **Visitante:** consulta la disponibilidad pública.
- **Jugador:** reserva, carga comprobante y consulta sus propias reservas.
- **Encargado:** opera la agenda, valida pagos, registra cobros y amplía turnos.
- **Dueño:** configura el local, administra encargados y consulta reportes.

## Historias principales

1. Como visitante, quiero ver horarios libres por fecha y deporte.
2. Como jugador, quiero apartar un horario y cargar la captura de Yape.
3. Como encargado, quiero validar el comprobante y confirmar la reserva.
4. Como encargado, quiero registrar reservas recibidas por llamada.
5. Como encargado, quiero registrar pagos en efectivo.
6. Como encargado, quiero ampliar un turno si la siguiente franja está libre.
7. Como dueño, quiero crear y desactivar encargados.
8. Como dueño o encargado, quiero recibir alertas de eventos pendientes.

## Reglas

- Una cancha no puede tener reservas superpuestas.
- Un jugador solo puede ver sus propios datos.
- El comprobante de Yape debe revisarse antes de confirmar.
- Una ampliación requiere disponibilidad en la siguiente franja.
- Cada acción sensible debe guardar usuario, fecha y hora.

## DDD

La versión productiva se organizará como monolito modular con estos contextos delimitados:

- Identidad y acceso.
- Catálogo del local.
- Reservas.
- Pagos y comprobantes.
- Operación.
- Notificaciones.
- SaaS y separación por local.

Los agregados principales serán Local, Cancha, Reserva, Pago, Comprobante y Usuario del local. La interfaz solicitará casos de uso al backend. Las reglas de concurrencia, permisos y saldos permanecerán en el dominio.

## Pendiente para producción

- Autenticación real con Google.
- Base de datos multi-local.
- Almacenamiento privado para capturas.
- Push y correo enviados desde servidor.
- Auditoría, copias de seguridad y monitoreo.
- Integración de dominio y despliegue definitivo.
