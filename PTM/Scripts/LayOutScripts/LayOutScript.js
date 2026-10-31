// Sidebar toggle functionality
document.addEventListener('DOMContentLoaded', function () {
    const sidebarToggle = document.getElementById('sidebarToggle');   // boton dentro del menu
    const menuToggleTop = document.getElementById('btnToggleMenu');   // boton del topbar
    const sidebar = document.getElementById('accordionSidebar');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    const dashboardLink = document.getElementById('Dashboard');
    const body = document.body;
    const BREAKPOINT = 991;   // debajo de esto el menu se abre encima del contenido

    // Marcar link activo según la página actual
    function markActiveLink() {
        const currentUrl = window.location.pathname.toLowerCase();
        const navLinks = sidebar.querySelectorAll('.nav-link, .collapse-item');

        navLinks.forEach(link => {
            link.classList.remove('active');
            const href = link.getAttribute('href');
            const dataPage = link.getAttribute('data-page');

            // Si tiene data-page, usar eso para identificar la página
            if (dataPage) {
                if (currentUrl.includes(dataPage)) {
                    link.classList.add('active');
                }
            }
            // Si tiene href normal (no #), comparar con la URL
            else if (href && href !== '#') {
                const linkPath = href.toLowerCase().replace('../', '');
                if (currentUrl.includes(linkPath)) {
                    link.classList.add('active');

                    // Si es un collapse-item, encontrar el collapse padre y abrirlo
                    const collapseParent = link.closest('.collapse');
                    if (collapseParent) {
                        collapseParent.classList.add('show');
                        // También marcar el botón dropdown como activo
                        const collapseId = collapseParent.id;
                        const dropdownButton = document.querySelector(`[data-target="#${collapseId}"]`);
                        if (dropdownButton) {
                            dropdownButton.classList.add('active');
                        }
                    }

                    // Si es un dropdown (nav-link con data-target), expandir su contenedor
                    const target = link.getAttribute('data-target');
                    if (target && link.classList.contains('btnDropDown')) {
                        const collapseElement = document.querySelector(target);
                        if (collapseElement) {
                            collapseElement.classList.add('show');
                        }
                    }
                }
            }
        });

        // Excepción especial: marcar Dashboard como activo si estamos en DashboardMolinos
        if (currentUrl.includes('dashboardmolinos') && dashboardLink) {
            dashboardLink.classList.add('active');
        }
    }

    //------ MENU LATERAL: ocultar / mostrar ------
    function esMovil() {
        return window.innerWidth <= BREAKPOINT;
    }

    function leerMenuGuardado() {
        try {
            return localStorage.getItem('menuOculto');
        } catch (e) {
            return null;
        }
    }

    function guardarMenuOculto(oculto) {
        try {
            localStorage.setItem('menuOculto', oculto ? '1' : '0');
        } catch (e) { /* localStorage no disponible */ }
    }

    function actualizarBotonMenu() {
        if (!menuToggleTop) return;
        const oculto = esMovil()
            ? !body.classList.contains('menu-abierto')
            : body.classList.contains('menu-oculto');
        menuToggleTop.setAttribute('aria-expanded', oculto ? 'false' : 'true');
    }

    function cerrarMenuMovil() {
        body.classList.remove('menu-abierto');
        if (sidebarOverlay) sidebarOverlay.classList.remove('visible');
        actualizarBotonMenu();
    }

    //aplica el estado que corresponde al modo (movil / escritorio)
    function aplicarEstadoMenu(modo) {
        if (modo === 'movil') {
            body.classList.remove('menu-oculto');
            cerrarMenuMovil();
        } else {
            body.classList.remove('menu-abierto');
            if (sidebarOverlay) sidebarOverlay.classList.remove('visible');
            body.classList.toggle('menu-oculto', leerMenuGuardado() === '1');
            actualizarBotonMenu();
        }
    }

    function alternarMenu() {
        if (esMovil()) {
            body.classList.toggle('menu-abierto');
            if (sidebarOverlay) {
                sidebarOverlay.classList.toggle('visible', body.classList.contains('menu-abierto'));
            }
        } else {
            body.classList.remove('menu-abierto');
            body.classList.toggle('menu-oculto');
            guardarMenuOculto(body.classList.contains('menu-oculto'));
        }

        actualizarBotonMenu();

        //las graficas de Highcharts se reajustan al nuevo ancho
        setTimeout(function () {
            window.dispatchEvent(new Event('resize'));
        }, 320);
    }

    if (menuToggleTop) {
        menuToggleTop.addEventListener('click', function (e) {
            e.preventDefault();
            alternarMenu();
        });
    }

    //boton que vive dentro del menu (solo se ve en pantallas chicas)
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', function (e) {
            e.preventDefault();
            alternarMenu();
        });
    }

    //cerrar el menu al tocar el fondo oscuro
    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', function () {
            cerrarMenuMovil();
        });
    }

    //cerrar el menu al navegar (solo en pantallas chicas)
    const sidebarLinks = sidebar.querySelectorAll('a');
    sidebarLinks.forEach(link => {
        link.addEventListener('click', function () {
            if (esMovil()) {
                cerrarMenuMovil();
            }
        });
    });

    // Dashboard navigation
    if (dashboardLink) {
        dashboardLink.addEventListener('click', function (e) {
            e.preventDefault();
            const tipoUsuario = localStorage.getItem('tipousuario');

            if (tipoUsuario === 'AdmMolinos') {
                window.location.replace("../Molinos/DashboardMolinos");
            } else {
                window.location.replace("../Inicio/Index");
            }
        });
    }

    //aplicamos el estado inicial y solo lo recalculamos si cambia el modo
    let modoActual = esMovil() ? 'movil' : 'escritorio';
    aplicarEstadoMenu(modoActual);

    window.addEventListener('resize', function () {
        const modo = esMovil() ? 'movil' : 'escritorio';
        if (modo !== modoActual) {
            modoActual = modo;
            aplicarEstadoMenu(modo);
        } else {
            actualizarBotonMenu();
        }
    });

    // Marcar link activo al cargar la página
    markActiveLink();
});

function btnCircleToggle() {

    if (document.getElementById('accordionSidebar').classList.contains('toggled')) {
        document.getElementById('sidebarToggle').classList.remove('fa-arrow-right')
        document.getElementById('sidebarToggle').classList.add('fa-arrow-left')
    } else {
        document.getElementById('sidebarToggle').classList.remove('fa-arrow-left')
        document.getElementById('sidebarToggle').classList.add('fa-arrow-right')
    }
}

function btnDropDown() {

    if (document.getElementById('accordionSidebar').classList.contains('toggled')) {
        document.getElementById('arrowIcon').style.display = 'none'
        return;
    }
}

function logOut() {
    fetch("/Login/LogOut").then((reponse) => {
        return reponse.ok ? reponse.json() : Promise.reject(reponse)
    }).then((jsonData) => {
        if (jsonData.status == 200) {
            window.location.replace('/')
        } else {
            window.location.replace('/')
        }
    }).catch((error) => {
        console.log(error)
        window.location.replace('/')
    })
}

//TODO: Actions

$(document).on("click", ".btnDropDown", function () {
    btnDropDown();
});

$(document).on("click", "#btnlogOut", function () {
    logOut();
});