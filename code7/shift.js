/* CODE 7 v70 — وضع المناوبة اتدمج في غرفة العمليات (ops.js).
   أي مدخل قديم للمناوبة بيفتح غرفة العمليات الموحدة. */
(function () {
  var b = document.getElementById('btnShift');
  if (b) b.onclick = function () { var o = document.getElementById('btnOps'); if (o) o.click(); };
})();
