//Variables de Graficas CORRUGADOS
//variables para la grafica de volumenes
let CORRLINEAS = [];
let CORRVOLUMEN = [];
let NombresSkuCORR = []; //aqui guardamos los nombres de los codigos
//variables para la grafica de sobrepeso
let SobrepesoObjetivoCORR = [];
let SobrePesoGrafCORR = [];
//variables para la grafica de scrap
let ScrapKGCORR = [];
let ScrapPorcentCORR = [];
let ScrapObjetivoCORR = [];
//variables para la grafica de eficiencia
let EficienciaGrafCORR = [];

//let planta; (no la declaramos aqui, desde el layout.js se declara la variable, aqui solo la consumimos)
//let turno; (no la declaramos aqui, desde el layout.js se declara la variable, aqui solo la consumimos)
let SobrepesoObjActual;
let ScrapObjActual;
const loader = document.getElementById('loaderDiv');

//Variables de Titulos CORR
let VolumenCORR = 0;
let SobrePesoCORR = 0;
let EficienciaCORR = 0;
let ScrapPtCORR = 0
let PesoEstandarCORR = 0;
let kgPproductoCORR = 0;
let sumScrapKgCORR = 0;
let planta = localStorage.planta == '335' ? '2' : '1';

//paleta corporativa de las graficas
const coloresCorr = {
    volumen: '#0058A1',
    objetivo: '#94a3b8',
    sobrepeso: '#b26a00',
    eficiencia: '#2e7d32'
};

//tema claro para las graficas
const temaClaroCorr = {
    chart: {
        backgroundColor: '#ffffff',
        plotBackgroundColor: null,
        style: { fontFamily: 'Nunito, sans-serif' }
    },
    title: {
        style: { color: '#0058A1', fontSize: '15px', fontWeight: '700' },
        align: 'left'
    },
    subtitle: { style: { color: '#6b7a8c' } },
    xAxis: {
        gridLineColor: '#edf0f3',
        lineColor: '#ccd6eb',
        tickColor: '#ccd6eb',
        labels: { style: { color: '#343a40' } },
        title: { style: { color: '#6b7a8c', fontSize: '12px' } }
    },
    yAxis: {
        gridLineColor: '#edf0f3',
        lineColor: '#ccd6eb',
        tickColor: '#ccd6eb',
        labels: { style: { color: '#343a40' } },
        title: { style: { color: '#6b7a8c', fontSize: '12px' } }
    },
    legend: {
        itemStyle: { color: '#343a40', fontWeight: '600' },
        itemHoverStyle: { color: '#0058A1' }
    },
    tooltip: {
        backgroundColor: '#ffffff',
        borderColor: '#dbe3ec',
        style: { color: '#343a40' }
    },
    credits: { enabled: false }
};

//funcion principal
$(function () {
    loader.style.display = "flex";

    //SWIPERS
    //iniciamos el Swiper Corrugados
    const swiperCORR = new Swiper('#swiperCorrugados', {
        // Navigation arrows
        navigation: {
            nextEl: '#swiperCorrugados .swiper-button-next',
            prevEl: '#swiperCorrugados .swiper-button-prev',
        },
        // And if we need scrollbar
        scrollbar: {
            el: '#swiperCorrugados .swiper-scrollbar',
        },

        // Optional parameters
        direction: 'horizontal',
        loop: false,
        rewind: true,

        autoplay: {
            delay: 5000, // tiempo de espera entre cada transición en milisegundos
            disableOnInteraction: false, // si el usuario interactúa con el swiper, detener la reproducción automática
        },
    });

    //activamos y desactivamos el autoplay dependiendo la posicion del mouse
    var swiperContainer = document.querySelector('#swiperCorrugados .swiper-wrapper');
    swiperContainer.addEventListener('mouseover', function () {
        swiperCORR.autoplay.stop();
    });
    swiperContainer.addEventListener('mouseout', function () {
        swiperCORR.autoplay.start();
    });

    //mostramos el turno correspondiente
    turno = obtenerTurno();
    document.getElementById("labelTurno").innerText = turno;

    //pintamos los pills del encabezado
    const hoy = new Date();
    const fechaHoy = String(hoy.getDate()).padStart(2, '0') + '/' +
        String(hoy.getMonth() + 1).padStart(2, '0') + '/' + hoy.getFullYear();
    const pillFecha = document.getElementById("corrFecha");
    const pillPlanta = document.getElementById("corrPlanta");
    if (pillFecha) { pillFecha.textContent = fechaHoy; }
    if (pillPlanta) { pillPlanta.textContent = planta; }

    //cargamos el dashboard
    cargarDashboard();

    //---------FUNCIONES-------
    //limpia las variables antes de volver a consultar
    function reiniciarDatos() {
        VolumenCORR = 0;
        SobrePesoCORR = 0;
        EficienciaCORR = 0;
        ScrapPtCORR = 0;
        PesoEstandarCORR = 0;
        kgPproductoCORR = 0;
        sumScrapKgCORR = 0;

        CORRLINEAS = [];
        CORRVOLUMEN = [];
        NombresSkuCORR = [];
        SobrepesoObjetivoCORR = [];
        SobrePesoGrafCORR = [];
        ScrapKGCORR = [];
        ScrapPorcentCORR = [];
        ScrapObjetivoCORR = [];
        EficienciaGrafCORR = [];

        $("#volumenCorrugadosTitle").text("--");
        $("#SobrepesoCorrugadosTitle").text("--");
        $("#EficienciaCorrugadosTitle").text("--");
        $("#corrLineasCount").text("0");
        $("#corrEmpty").addClass("is-hidden");
    }

    //destruye la grafica anterior para no duplicar instancias al recargar
    function destruirGrafica(contenedorId) {
        const contenedor = document.getElementById(contenedorId);
        if (!contenedor || !window.Highcharts || !Highcharts.charts) {
            return;
        }
        const grafica = Highcharts.charts.find(function (c) { return c && c.renderTo === contenedor; });
        if (grafica) {
            grafica.destroy();
        }
    }

    //carga los dos endpoints y apaga el loader cuando ambos terminan
    function cargarDashboard() {
        loader.style.display = "flex";
        reiniciarDatos();

        Promise.allSettled([
            ObtenerDatosCorrugados(planta),
            ObtenerDatosGraficasCorrugado(planta, turno)
        ]).then(function () {
            loader.style.display = "none";
        });
    }

    //Obtiene los datos de los titulos para corrugados
    function ObtenerDatosCorrugados(planta) {

        let data = {
            "planta": planta,
            "proceso": "Corrugado"
        }
        return fetch("/ProductoTerminado/GetAllPtPvc", {       //obtenerProductosTerminados
            method: "POST",
            headers: {
                'Content-Type': 'application/json;charset=utf-8'
            },
            body: JSON.stringify(data)
        }).then((response) => {
            return response.ok ? response.json() : Promise.reject(response)
        }).then((jsonData) => {
            //si el controlador devolvio un error, lo mostramos (antes habia una asignacion en lugar de comparacion)
            if (jsonData.status != 200) {
                throw new Error(typeof jsonData.data === "string" ? jsonData.data : "HTTP " + jsonData.status);
            }

            let CORRJson = JSON.parse(jsonData.data)
            let productotermCorrug = (CORRJson && CORRJson.reportesProdTerm) ? CORRJson.reportesProdTerm : []

            for (let x = 0; x < productotermCorrug.length; x++) {
                VolumenCORR += Number(productotermCorrug[x].pesoTotal) || 0;
                sumScrapKgCORR += Number(productotermCorrug[x].scrapTotal) || 0;
                PesoEstandarCORR += (Number(productotermCorrug[x].pUnitEstandar) || 0) * (Number(productotermCorrug[x].numTubos) || 0);
                kgPproductoCORR += (Number(productotermCorrug[x].kgPproducto) || 0) * (Number(productotermCorrug[x].horasTrabajo) || 0);
            }

            //calculamos el sobrepeso (sin dividir entre cero)
            SobrePesoCORR = PesoEstandarCORR === 0 ? 0 : ((VolumenCORR / PesoEstandarCORR) - 1) * 100;
            //calculamos la eficiencia
            EficienciaCORR = kgPproductoCORR === 0 ? 0 : (VolumenCORR / kgPproductoCORR) * 100;
            //Calculamos el scrap porcentual
            const totalScrapBase = sumScrapKgCORR + VolumenCORR;
            ScrapPtCORR = totalScrapBase === 0 ? 0 : (sumScrapKgCORR / totalScrapBase) * 100;

            //llenamos los titulos (el sufijo % lo pone la vista)
            $("#volumenCorrugadosTitle").text(`${VolumenCORR.toFixed(2)}`);
            $("#SobrepesoCorrugadosTitle").text(`${SobrePesoCORR.toFixed(2)}`);
            $("#EficienciaCorrugadosTitle").text(`${EficienciaCORR.toFixed(2)}`);

        }).catch((error) => {
            console.error("Error en ObtenerDatosCorrugados:", error);
            iziToast.error({
                position: "topRight",
                title: `NO SE OBTUVO EL VOLUMEN`,
                message: `<p>Motivo: ${error}</p>`,
            });
            throw error;
        })
    }

    //funcion para obtener los datos de graficos de ppvc (si el resultado es ok, llamamos a "CrearGraficos()")
    function ObtenerDatosGraficasCorrugado(planta, turno) {

        let data = {
            "planta": planta,
            "turno": turno,
            "proceso": "Corrugado"
        }
        return fetch("/Inicio/GetDataGraph", {
            method: "POST",
            headers: {
                'Content-Type': 'application/json;charset=utf-8'
            },
            body: JSON.stringify(data)
        }).then((response) => {
            return response.ok ? response.json() : Promise.reject(response)
        }).then((jsonData) => {
            if (jsonData.status != 200) {
                throw new Error(jsonData.response || (typeof jsonData.data === "string" ? jsonData.data : "HTTP " + jsonData.status));
            }

            let CorrVolumenJson = JSON.parse(jsonData.data)
            let KPISdatosVolumenesCorr = (CorrVolumenJson && CorrVolumenJson.kpiSdatosVolumenes) ? CorrVolumenJson.kpiSdatosVolumenes : []

            //asiganmos los valores a las variables
            for (let x = 0; x < KPISdatosVolumenesCorr.length; x++) {
                //lineas
                CORRLINEAS.push(KPISdatosVolumenesCorr[x].linea)
                // Asegurarse de que volumen es un numero puro y no un array
                let volumen = parseFloat(KPISdatosVolumenesCorr[x].volumen);
                CORRVOLUMEN.push(isNaN(volumen) ? 0 : volumen);
                //Codigos
                NombresSkuCORR.push(KPISdatosVolumenesCorr[x].codigos);
                //Sobrepeso Objetivo
                SobrepesoObjetivoCORR.push(KPISdatosVolumenesCorr[x].sobrepesoObjetivo);
                //Sobrepeso
                SobrePesoGrafCORR.push(KPISdatosVolumenesCorr[x].sobrepeso);
                //Eficiencia
                EficienciaGrafCORR.push(KPISdatosVolumenesCorr[x].eficiencia);
                //Scrap Kg
                ScrapKGCORR.push(KPISdatosVolumenesCorr[x].scrapKG);
                //Scrap %
                ScrapPorcentCORR.push(KPISdatosVolumenesCorr[x].scrapPorcent);
                //Scrap Objetivo
                ScrapObjetivoCORR.push(KPISdatosVolumenesCorr[x].scrapObjetivo);

                //guardamos los sobrepeso y scrap objetivos
                SobrepesoObjActual = KPISdatosVolumenesCorr[x].sobrepesoObjetivo;
                ScrapObjActual = KPISdatosVolumenesCorr[x].scrapObjetivo;
            }

            //creamos los graficas una vez que ya tenemos todas las variables con sus datos
            CrearGraficos();

        }).catch((error) => {
            console.error("Error en ObtenerDatosGraficasCorrugado:", error);
            iziToast.warning({
                position: "topRight",
                title: `NO SE OBTUVIERON LAS GRAFICAS`,
                message: `<p>Motivo: ${error}</p>`,
            });
            throw error;
        })
    }

    //funcion para crear los graficos, una vez que todas las variables tienen su valor
    function CrearGraficos() {
        //consideramos que hay informacion cuando alguna linea trae produccion o indicadores reales
        const hayProduccion = CORRVOLUMEN.some(function (v) { return Number(v) > 0; }) ||
            SobrePesoGrafCORR.some(function (v) { return Number(v) !== 0; }) ||
            EficienciaGrafCORR.some(function (v) { return Number(v) > 0; });
        const lineasConDatos = hayProduccion ? CORRLINEAS.length : 0;

        //cantidad de lineas y aviso de sin informacion
        $("#corrLineasCount").text(lineasConDatos);
        if (hayProduccion) {
            $("#corrEmpty").addClass("is-hidden");
        } else {
            $("#corrEmpty").removeClass("is-hidden");
        }

        //destruimos las graficas anteriores (al dar Actualizar)
        destruirGrafica('VolumenesCorrugados');
        destruirGrafica('SobrepesoCorrugados');
        destruirGrafica('EficienciaCorrugados');

        Highcharts.setOptions(temaClaroCorr);

        //--Grafica De Volumenes
        Highcharts.chart('VolumenesCorrugados', {
            chart: {
                type: 'column'
            },
            colors: [coloresCorr.volumen],
            title: {
                text: 'Volumen por línea (kg)'
            },
            xAxis: {
                categories: CORRLINEAS,
                title: {
                    text: 'Líneas'
                }
            },
            yAxis: [{
                min: 0,
                allowDecimals: true,
                title: {
                    text: 'Volumen en kg'
                }
            }],
            legend: {
                shadow: false
            },
            tooltip: {
                shared: true,
                formatter: function () {
                    var index = this.point.index;
                    return '<b>' + NombresSkuCORR[index] + '</b>: ' + this.y + ' kg';
                }
            },
            plotOptions: {
                column: {
                    grouping: false,
                    shadow: false,
                    borderWidth: 0,
                    borderRadius: 4
                }
            },
            series: [{
                name: 'Volumen',
                data: CORRVOLUMEN,
                pointPadding: 0,
                pointPlacement: 0
            }]
        });

        //--Grafica De Sobrepeso
        Highcharts.chart('SobrepesoCorrugados', {
            chart: {
                type: 'line'
            },
            colors: [coloresCorr.objetivo, coloresCorr.sobrepeso],
            title: {
                text: 'Sobrepeso por línea (%)'
            },
            xAxis: {
                categories: CORRLINEAS,
                title: {
                    text: 'Líneas'
                }
            },
            yAxis: {
                title: {
                    text: '%'
                }
            },
            tooltip: {
                shared: true,
                valueSuffix: ' %'
            },
            plotOptions: {
                line: {
                    dataLabels: {
                        enabled: true,
                        format: '{y:.1f}'
                    },
                    enableMouseTracking: true,
                    marker: { radius: 4 }
                }
            },
            series: [{
                name: 'Sobrepeso objetivo',
                data: SobrepesoObjetivoCORR,
                dashStyle: 'ShortDot'
            }, {
                name: 'Sobrepeso real',
                data: SobrePesoGrafCORR
            }]
        });

        //--Grafica De Eficiencia
        Highcharts.chart('EficienciaCorrugados', {
            chart: {
                type: 'bar'
            },
            colors: [coloresCorr.eficiencia],
            title: {
                text: 'Eficiencia por línea (%)'
            },
            xAxis: {
                categories: CORRLINEAS,
                title: {
                    text: 'Líneas'
                },
                gridLineWidth: 1,
                lineWidth: 0
            },
            yAxis: {
                min: 0,
                title: {
                    text: '',
                    align: 'high'
                },
                labels: {
                    overflow: 'justify'
                },
                gridLineWidth: 0
            },
            tooltip: {
                formatter: function () {
                    var index = this.point.index;
                    return '<b>' + NombresSkuCORR[index] + '</b>: ' + this.y + ' %';
                }
            },
            plotOptions: {
                bar: {
                    borderRadius: 4,
                    dataLabels: {
                        enabled: true
                    },
                    groupPadding: 0.1
                }
            },
            legend: {
                enabled: false
            },
            series: [{
                name: '% Eficiencia real',
                data: EficienciaGrafCORR
            }]
        });

        //recalculamos el carrusel para que las graficas queden bien dimensionadas
        if (swiperCORR && typeof swiperCORR.update === 'function') {
            swiperCORR.update();
            swiperCORR.slideTo(0, 0);
        }
    }

    //obtenemos el turno de acuerdo a la hora actual
    function obtenerTurno() {
        var horaInicio = new Date();
        horaInicio.setHours(4, 30, 0);
        var horaFin = new Date();
        horaFin.setHours(16, 30, 0);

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

    //---BTNS---
    //Btn Actualizar, recarga sin refrescar la pagina
    $(document).on("click", "#corrRefresh", function () {
        turno = obtenerTurno();
        document.getElementById("labelTurno").innerText = turno;
        cargarDashboard();
    });

});
