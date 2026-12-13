/**
 * Agenda para la pantalla Echo del iPad.
 *
 * Se pega en https://script.google.com (proyecto nuevo) y se implementa como
 * "Aplicación web" → Ejecutar como: Yo → Quién tiene acceso: Cualquier usuario.
 * Lee tus calendarios de Google directamente; solo responde a quien tenga la CLAVE.
 */
var CLAVE = 'CAMBIA_ESTA_CLAVE';
var TZ = 'America/Bogota';

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.clave !== CLAVE) return salida({ ok: false, error: 'clave' }, p.callback);

  var ahora = new Date();
  var hoy = Utilities.formatDate(ahora, TZ, 'yyyy-MM-dd');
  var manana = Utilities.formatDate(new Date(ahora.getTime() + 864e5), TZ, 'yyyy-MM-dd');
  var desde = new Date(ahora.getTime() - 864e5);
  var hasta = new Date(ahora.getTime() + 3 * 864e5);

  var vistos = {}, eventos = [];
  CalendarApp.getAllCalendars().forEach(function (cal) {
    if (cal.isHidden() || !cal.isSelected()) return;
    cal.getEvents(desde, hasta).forEach(function (ev) {
      var todoDia = ev.isAllDayEvent();
      var ini = ev.getStartTime(), fin = ev.getEndTime();
      if (fin <= ahora) return; // ya terminó
      var fecha = Utilities.formatDate(ini, TZ, 'yyyy-MM-dd');
      if (fecha < hoy) fecha = hoy; // empezó antes y sigue hoy
      if (fecha !== hoy && fecha !== manana) return;
      var hora = todoDia ? null : Utilities.formatDate(ini, TZ, 'HH:mm');
      var titulo = ev.getTitle() || '(sin título)';
      var k = fecha + hora + titulo.toLowerCase();
      if (vistos[k]) return; // p. ej. festivos repetidos en dos calendarios
      vistos[k] = 1;
      eventos.push({ dia: fecha === hoy ? 'hoy' : 'mañana', hora: hora, titulo: titulo });
    });
  });

  eventos.sort(function (a, b) {
    var ka = (a.dia === 'hoy' ? '0' : '1') + (a.hora ? '1' + a.hora : '0');
    var kb = (b.dia === 'hoy' ? '0' : '1') + (b.hora ? '1' + b.hora : '0');
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  return salida({ ok: true, eventos: eventos }, p.callback);
}

// JSONP: el Safari de iOS 12 lo carga con una etiqueta <script>, sin problemas de CORS.
function salida(obj, callback) {
  var json = JSON.stringify(obj);
  if (callback && /^[\w$]+$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
