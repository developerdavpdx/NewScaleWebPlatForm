/* =====================================================================
   DeployWatcher - Aviso de mantenimiento y reconexion
   ---------------------------------------------------------------------
   - Detecta la pagina app_offline.htm en respuestas fetch / jQuery AJAX.
   - Muestra un aviso flotante (sin backdrop) y consulta /Login/Ping cada 2 s.
   - Cuando el sitio responde, oculta el aviso.
   - Deja DataTables en errMode = 'none' para evitar alert() durante la ventana.
   Todo va en try/catch: si algo falla, no debe romper la pagina.
   ===================================================================== */
(function () {
    'use strict';

    var AVISO_ID = 'deploy-watcher-aviso';
    var estado = { enMantenimiento: false, timer: null, aviso: null };

    function inyectarEstilos() {
        if (document.getElementById('deploy-watcher-css')) { return; }

        var estilo = document.createElement('style');
        estilo.id = 'deploy-watcher-css';
        estilo.textContent =
            '#' + AVISO_ID + '{position:fixed;top:14px;right:14px;z-index:2147483000;max-width:360px;' +
            'background:#fff8e1;border:1px solid #ffd54f;color:#7b5800;border-radius:10px;' +
            'padding:12px 16px;font-family:Nunito,Segoe UI,Tahoma,sans-serif;font-size:13px;' +
            'box-shadow:0 6px 24px rgba(0,0,0,.18);display:flex;gap:10px;align-items:flex-start;}' +
            '#' + AVISO_ID + ' b{display:block;margin-bottom:2px;}' +
            '#' + AVISO_ID + ' .dw-spin{width:14px;height:14px;border:2px solid #d9a400;' +
            'border-top-color:transparent;border-radius:50%;animation:dw-spin .8s linear infinite;margin-top:2px;flex:0 0 auto;}' +
            '@keyframes dw-spin{to{transform:rotate(360deg);}}';
        document.head.appendChild(estilo);
    }

    function mostrarAviso() {
        if (estado.aviso) { return; }
        inyectarEstilos();

        var aviso = document.createElement('div');
        aviso.id = AVISO_ID;
        aviso.setAttribute('role', 'status');
        aviso.innerHTML =
            '<span class="dw-spin"></span>' +
            '<span><b>Sistema en mantenimiento</b>' +
            'Estamos publicando una actualizacion. El aviso desaparecera automaticamente.</span>';

        document.body.appendChild(aviso);
        estado.aviso = aviso;
    }

    function ocultarAviso() {
        if (estado.aviso && estado.aviso.parentNode) {
            estado.aviso.parentNode.removeChild(estado.aviso);
        }
        estado.aviso = null;
    }

    function esMantenimiento(texto) {
        if (!texto) { return false; }
        return texto.indexOf('id="app-offline"') !== -1 ||
               texto.indexOf('El sistema est') !== -1 && texto.indexOf('mantenimiento') !== -1;
    }

    function ping() {
        fetch('/Login/Ping', { cache: 'no-store', headers: { 'Accept': 'application/json' } })
            .then(function (r) { return r.ok ? r.json() : Promise.reject(r); })
            .then(function (data) {
                if (data && data.ok && estado.enMantenimiento) {
                    estado.enMantenimiento = false;
                    ocultarAviso();
                    detenerPing();
                }
            })
            .catch(function () { /* sigue en mantenimiento */ });
    }

    function iniciarPing() {
        if (estado.timer) { return; }
        estado.timer = setInterval(ping, 2000);
    }

    function detenerPing() {
        if (estado.timer) {
            clearInterval(estado.timer);
            estado.timer = null;
        }
    }

    function entrarMantenimiento() {
        if (estado.enMantenimiento) { return; }
        estado.enMantenimiento = true;
        mostrarAviso();
        iniciarPing();
    }

    // ---- fetch ----
    if (window.fetch) {
        var fetchOriginal = window.fetch;
        window.fetch = function () {
            var promesa = fetchOriginal.apply(this, arguments);
            try {
                promesa.then(function (resp) {
                    try {
                        var tipo = (resp.headers.get('content-type') || '').toLowerCase();
                        if (tipo.indexOf('text/html') !== -1) {
                            resp.clone().text().then(function (texto) {
                                if (esMantenimiento(texto)) { entrarMantenimiento(); }
                            }).catch(function () { });
                        }
                    } catch (e) { }
                }).catch(function () { });
            } catch (e) { }
            return promesa;
        };
    }

    // ---- jQuery AJAX + DataTables ----
    if (window.jQuery) {
        try {
            window.jQuery(document).ajaxComplete(function (evento, xhr) {
                try {
                    if (xhr && esMantenimiento(xhr.responseText)) { entrarMantenimiento(); }
                } catch (e) { }
            });
        } catch (e) { }

        try {
            if (window.jQuery.fn && window.jQuery.fn.dataTable && window.jQuery.fn.dataTable.ext) {
                window.jQuery.fn.dataTable.ext.errMode = 'none';
            }
        } catch (e) { }
    }

    // ---- Si la pagina actual ya es el app_offline ----
    try {
        if (document.getElementById('app-offline')) { entrarMantenimiento(); }
    } catch (e) { }
})();
