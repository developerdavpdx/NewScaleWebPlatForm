let planta;
let turno = obtenerTurno();
const loader = document.getElementById('loaderDiv')
var VistaMolinos

//Variables de Titulos
let VolumenMolienda = 0;
let KgHoraReal = 0;
let HorasDiferencia = 0;

//variables graficos
let MolinoLINEAS = [];
let MolinoVOLUMEN = [];
let KgHoraObjetivoMolino = [];
let KgHoraRealMolino = [];

//Nos aseguramos de que el switch se setee correctamente de acuerdo a la vista cargada
localStorage.setItem('VistaMolinosActiva', '1');

//imprimimos el turno correspondiente al inicio
document.getElementById("labelTurno").innerText = turno;

//funcion principal
$(document).ready(async () => {
    //verificamos si el switch debe o no estar activado
    var VistaMolinos = localStorage.getItem('VistaMolinosActiva');
    //console.log(VistaMolinos)
    $("#SwitchMolino").prop("checked", VistaMolinos === '1');

    //obtenemos la fecha de hoy con el formato correcto
    let FechaActual = new Date();
    let year = FechaActual.getFullYear();
    let month = String(FechaActual.getMonth() + 1).padStart(2, '0');
    let day = String(FechaActual.getDate()).padStart(2, '0');
    let FechaInicioDashboard = `${year}-${month}-${day}`;
    let FechaFinDashboard = `${year}-${month}-${day}`;

    //obtenemos la planta
    localStorage.planta == '335' ? planta = '2' : planta = '1';

    // obtenemos los datos de los titulos y graficos
    ObtenerDatosMolinos(planta, turno, FechaInicioDashboard, FechaFinDashboard);
})

//obtenemos los datos de los titulos y graficos, posterior se dibujan los datos
function ObtenerDatosMolinos(planta, turno, FechaInicioDashboard, FechaFinDashboard) {

    loader.style.display = "flex";

    //armamos los datos que enviaremos al controler
    let data = {
        "Planta": planta,
        "Turno": turno,
        "FechaInicio": FechaInicioDashboard,
        "FechaFin": FechaFinDashboard
    }

    fetch("/Molinos/DatosDashboard", {
        method: "POST",
        headers: {
            "Content-Type": "application/json;charset=utf-8",
        },
        body: JSON.stringify(data)
    }).then((response) => {
        if (response.ok) {
            return response.json();
        } else {
            return response.json().then((errorData) => {
                // Si la respuesta no es 200,
                return Promise.reject(errorData.message || "Error en la solicitud dentro del controlador");
            });
        }
    }).then((jsonData) => {
        // revisamos que los datos devueltos sean válidos
        //console.log(jsonData);
        let DataJson = JSON.parse(jsonData.data)
        DashboardData = DataJson.dashboardData

        for (x = 0; x < DashboardData.length; x++) {

            //lenamos los datos de los graficos
            MolinoLINEAS.push(DashboardData[x].molino);
            MolinoVOLUMEN.push(DashboardData[x].pesoTot);
            KgHoraObjetivoMolino.push(DashboardData[x].kgHoraObjetivo);
            KgHoraRealMolino.push(DashboardData[x].kGxHora);

            //sumamos los volumenes para obtener el total para el titulo
            VolumenMolienda += DashboardData[x].pesoTot;
            HorasDiferencia = DashboardData[x].horasDif;

        }

        KgHoraReal = VolumenMolienda / HorasDiferencia;
        //llenamos la cabecera (titulos) [con formato de separacion con "coma" para los miles y "punto" con 2 decimales]
        $("#volumenMolinos").text(`${VolumenMolienda.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kg`);
        $("#KgHoraMolino").text(`${KgHoraReal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kg/Hora`);

        //dibujamos los graficos ya que tenemos los datos
        CrearGraficos()

        //Si no hay datos
        if (DashboardData.length == 0) {
            $("#volumenMolinos").text(`--`);
            $("#KgHoraMolino").text(`--`);
            iziToast.info({
                position: "topRight",
                title: `NO SE ENCONTRARON DATOS`,
                message: `<p>No existen registros para el turno actual</p>`,
            });
        }
    }).catch((error) => {
        console.error("Error en la solicitud ObtenerDatosMolinos:", error);
        iziToast.error({
            position: "topRight",
            title: `NO SE ENCONTRARON DATOS`,
            message: `<p>Motivo: ${error}</p>`,
        });
        loader.style.display = "none";
    });

}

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

function CrearGraficos() {
    //--Grafica De Volumenes Molinos
    Highcharts.setOptions({
        colors: ['#6c757d', '#adb5bd'],
    });

    Highcharts.chart('VolumenesMolino', {
        chart: {
            type: 'column'
        },
        title: {
            text: 'VOLUMEN POR MOLINO (KG)'
        },
        xAxis: {
            categories: MolinoLINEAS,
            title: {
                text: 'Molinos',
                style: {
                    fontSize: '15px'
                }
            }

        },
        yAxis: [{
            min: 0,
            allowDecimals: true, // Permitir decimales
            title: {
                text: 'Volumne en kg',
                style: {
                    fontSize: '15px'
                }
            }
        }],
        legend: {
            shadow: false
        },
        tooltip: {
            shared: true,
            formatter: function () {
                var index = this.point.index;
                return '<b>' + MolinoLINEAS[index] + '</b>: ' + this.y + ' kg';
            }
        },
        plotOptions: {
            column: {
                grouping: false,
                shadow: true,
                borderWidth: 0
            }
        },
        series: [{
            name: 'Volumen',
            data: MolinoVOLUMEN,
            pointPadding: 0,
            pointPlacement: 0
        }]
    });

    //--Grafica De Kg/Hora Molinos
    Highcharts.setOptions({
        colors: ['#df8a00', '#6c757d'],
    });

    Highcharts.chart('KgHoraMoloinos', {
        chart: {
            type: 'spline'
        },
        title: {
            text: 'KG/HORA'
        },
        xAxis: {
            categories: MolinoLINEAS,
            title: {
                text: 'Molinos',
                style: {
                    fontSize: '15px'
                }
            }
        },
        yAxis: {
            title: {
                text: 'Kg/Hora'
            },
            labels: {
                format: '{value}'
            }
        },
        tooltip: {
            crosshairs: true,
            shared: true
        },
        plotOptions: {
            spline: {
                marker: {
                    radius: 4,
                    lineColor: '#666666',
                    lineWidth: 1
                }
            }
        },
        series: [{
            name: 'kg/hr Objetivo',
            marker: {
                symbol: 'circle'
            },
            data: KgHoraObjetivoMolino
        }, {
            name: 'kg/hr Real',
            marker: {
                symbol: 'circle'
            },
            data: KgHoraRealMolino
        }]
    });

    loader.style.display = "none";
}

//SWIPERS
//iniciamos el Swiper
const swiperPPVC = new Swiper('#swiperMolinos', {
    // Navigation arrows
    navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev',
    },
    // And if we need scrollbar
    scrollbar: {
        el: '.swiper-scrollbar',
    },

    // Optional parameters
    direction: 'horizontal',
    loop: true,

    // If we need pagination
    pagination: {
        el: '.swiper-pagination',
    },
    autoplay: {
        delay: 5000, // tiempo de espera entre cada transición en milisegundos
        disableOnInteraction: false, // si el usuario interactúa con el swiper, detener la reproducción automática
    },
});


//activamos y desactivamos el autoplay dependiendo la posicion del mouse
var swiperContainer = document.querySelector('.swiper-wrapper');
swiperContainer.addEventListener('mouseover', function () {
    swiperPPVC.autoplay.stop();
});
swiperContainer.addEventListener('mouseout', function () {
    swiperPPVC.autoplay.start();
});

//------------ACTIONS
//btn cambiar a pvc
$(document).on("click", "#SwitchMolino", function () {
    if (this.checked) {
        console.log('El switch está encendido, la vista es de molinos');
        
    } else {
        console.log('El switch está apagado la vista es de pvc');
        //guardamos en la variable de localstorage y nos vamos a la vista de molinos despues de 1 segundo
        localStorage.setItem('VistaMolinosActiva', '0');
        //Cambiamos el valor de VistaMolinosActiva para cambiar de vista y layout
        var valor = "0";
        $.ajax({
            url: '../Login/CambiarVistaMolinos',
            type: 'POST',
            data: { valor: valor },
            success: function (response) {
                if (response.success) {
                    //console.log('VistaMolinosActiva actualizada con éxito en sesión');
                    if (valor === "0") {
                        //console.log("El valor de la variable cambio a 0")
                        // Redirigimos después de 1 segundo
                        setTimeout(function () {
                            window.location.replace("../Inicio/Index")
                        }, 1000);
                    } else {
                        //console.log("El valor de la variable NO CAMBIO");
                    }
                }
            },
            error: function (xhr, status, error) {
                console.error("Error al actualizar VistaMolinosActiva:", error);
            }
        });
    }
});