# Eau de Paris

Siga desde Gladys el contador de agua de su vivienda en París.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Eau de Paris** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** e introduzca el correo y la contraseña de su [cuenta de cliente de Eau de Paris](https://agence.eaudeparis.fr/). Opcionalmente cambie el intervalo de actualización (4 horas por defecto). Guarde y use **Probar la conexión**: la integración indica cuántos contratos ha encontrado. El servicio solo existe en Francia y solo a través de la nube: sus credenciales se envían únicamente a Eau de Paris.

## Uso

Cada contrato se convierte en un contador de agua en la pestaña **Descubrimiento** de Gladys. Añádalo para obtener dos sensores, en litros: el **índice del contador** y el **consumo desde la lectura anterior**. Las lecturas vienen del operador: cambian cuando Eau de Paris publica una nueva (a menudo a diario o menos), no en tiempo real.

## Escenas y paneles

- **Disparador — Nueva lectura del contador**: se activa cuando se publica un nuevo índice. Filtro por contador; variables: índice, consumo, fecha de lectura, contrato.
- **Acción — Actualizar la lectura del contador**: consulta el portal ahora (un contador, o todos si no se elige ninguno). Salidas: índice, consumo, nueva lectura o no.
- **Widget — Contador de agua**: índice, último consumo, fecha de lectura y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-eau-de-paris/issues).
