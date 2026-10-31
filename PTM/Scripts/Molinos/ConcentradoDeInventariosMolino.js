
//formateamos los valores para que devuelva los miles separados por "," [creamos esta funcion al inicio para que exista antes de intentar usarla]
function FarmatoConComas(number) {
    //si el valor es null o undefined retornamos "-"
    return number != null ? number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") : "-";
}

const loader = document.getElementById('loaderDiv')
let planta;
let turno;

//Tabla1
let tableInventarioInicial;
let rowsTabla1 = [
    ['SCRAP FOAM CORE', `<input class="text-center InputDin form-control ppvc-input" value="${FarmatoConComas(5300)}">`],
    ['SCRAP IPS', `<input class="InputDin text-center form-control ppvc-input" value="${FarmatoConComas(17000)}">`],
    ['SCRAP CPVC BALOR', `<input class="InputDin text-center form-control ppvc-input" value="${FarmatoConComas(4739)}">`],
];

//Tabla2
let tableEntradasScrap
let rowsTabla2 = [
    ['SCRAP FOAM CORE', FarmatoConComas(5300), FarmatoConComas(31045), 1, FarmatoConComas(2730), 50],
    ['SCRAP CLAY', FarmatoConComas(5300), FarmatoConComas(31045), 1, FarmatoConComas(2730), 50],
    ['SCRAP CPVC BALOR', FarmatoConComas(10904), FarmatoConComas(null), 1, FarmatoConComas(null), 17],
];

//Tabla3
let tableProduccionMolinos
let rowsTabla3 = [
    ['MOL IPS', FarmatoConComas(28760)],
    ['MOL DWV', FarmatoConComas(4500)],
    ['MOL CPVC BALOR', FarmatoConComas(27000)]
];

//Tabla3
let TableInventarioTeoricoMolinos
let rowsTabla4 = [
    [FarmatoConComas(283760)]
];


//variables para el filtro (las dejamos inicializadas para el caso donde no aplica filtro)[No agregamos las horas, dejamos el estandar de asignar horas en el api]
let FechaActual = new Date();
let year = FechaActual.getFullYear();
let month = String(FechaActual.getMonth() + 1).padStart(2, '0');
let day = String(FechaActual.getDate()).padStart(2, '0');
let FechaInicioFiltro = `${year}-${month}-${day}`;
let FechaFinFiltro = `${year}-${month}-${day}`;

$(function () {

    //idioma y estado vacio comunes a las 4 tablas
    const idiomaTablas = {
        emptyTable: "Sin información para mostrar",
        zeroRecords: "No se encontraron registros",
        info: "",
        infoEmpty: "",
        search: "Buscar:"
    };

    //Accedemos a las tabla donde dibujaremos los resultados
    //Tabla1
    tableInventarioInicial = $("#TableInvInicial").DataTable({
        ordering: false,
        responsive: false,
        autoWidth: false,
        paging: false,
        searching: false,
        info: false,
        lengthChange: false,
        language: idiomaTablas
    });

    //Tabla2
    tableEntradasScrap = $("#TableEntradasScrap").DataTable({
        ordering: false,
        responsive: false,
        autoWidth: false,
        paging: false,
        searching: false,
        info: false,
        lengthChange: false,
        language: idiomaTablas
    });

    //Tabla3
    tableProduccionMolinos = $("#TableProduccionMolinos").DataTable({
        ordering: false,
        responsive: false,
        autoWidth: false,
        paging: false,
        searching: false,
        info: false,
        lengthChange: false,
        language: idiomaTablas
    });

    //Tabla4
    TableInventarioTeoricoMolinos = $("#TableInventarioTeoricoMolinos").DataTable({
        ordering: false,
        responsive: false,
        autoWidth: false,
        paging: false,
        searching: false,
        info: false,
        lengthChange: false,
        language: idiomaTablas
    });

    //obtenemos la planta:
    localStorage.planta == '335' ? planta = '2' : planta = '1'
    //la mostramos en el pill del encabezado
    const pillPlanta = document.getElementById("ciPlanta");
    if (pillPlanta) {
        pillPlanta.textContent = planta;
    }
    //obtenemos el turno
    turno = obtenerTurno();

    //pintamos las 4 tablas con la informacion de la planta
    tableInventarioInicial.rows.add(rowsTabla1).draw()
    tableEntradasScrap.rows.add(rowsTabla2).draw()
    tableProduccionMolinos.rows.add(rowsTabla3).draw()
    TableInventarioTeoricoMolinos.rows.add(rowsTabla4).draw()

    // Escucha el evento 'input' para formatear el número mientras el usuario escribe
    $(document).on("input", ".ppvc-input", function () {
        // Elimina las comas para convertir el valor a un número, luego vuelve a formatearlo
        let rawValue = $(this).val().replace(/,/g, "");
        if (!isNaN(rawValue) && rawValue.length > 0) {
            $(this).val(FarmatoConComas(rawValue));
        }
    });

    //Funciones Auxiliares

    //function logOut() {
    //    localStorage.clear()
    //    window.location.href = "../../index.html"
    //};

    function obtenerTurno() {
        var horaInicio = new Date();
        horaInicio.setHours(5, 45, 1);
        var horaFin = new Date();
        horaFin.setHours(17, 45, 0);

        // Obtener la hora actual
        var horaActual = new Date();

        // Establecer los segundos a cero en la hora actual
        horaActual.setSeconds(0);

        // Comparar si la hora actual está dentro del rango de horas
        if (horaActual >= horaInicio && horaActual <= horaFin) {
            return 1
        } else {
            return 2
        }
    }

    //ACTIONS
    //Btn cerrar sesion
    //$(document).on("click", "#BtnLogOutReportes", function () {
    //    logOut();
    //});


});
