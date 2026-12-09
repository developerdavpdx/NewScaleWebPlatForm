using Newtonsoft.Json;
using PTM.Models;
using System;
using System.Collections.Generic;
using System.Configuration;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Threading.Tasks;
using System.Web.Mvc;

namespace PTM.Controllers
{
    public class LoginController : Controller
    {
        private readonly string webapi = ConfigurationManager.AppSettings["WebApiURL"];

        public ActionResult Index()
        {
            return View();
        }

        /// <summary>
        /// Ping ligero para el DeployWatcher: confirma que el sitio esta vivo
        /// y devuelve el ambiente configurado (TEST / PROD / LOCAL).
        /// </summary>
        [HttpGet]
        public ActionResult Ping()
        {
            string ambiente = ConfigurationManager.AppSettings["Ambiente"] ?? "LOCAL";

            return Json(new
            {
                status = 200,
                ok = true,
                ambiente = ambiente,
                hora = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss")
            }, JsonRequestBehavior.AllowGet);
        }

        [HttpPost]
        public async Task<ActionResult> Login(string userEmail, string password)
        {
            try
            {
                if (userEmail != null && password != null)
                {
                    using (HttpClient http = new HttpClient())
                    {
                        var parametros = new
                        {
                            userEmail = userEmail,
                            password = password
                        };

                        var paramsUri = new StringContent(JsonConvert.SerializeObject(parametros), Encoding.UTF8, "application/json");
                        //var response = await http.PostAsync($"https://localhost:7227/api/Account/Login", paramsUri);
                        var response = await http.PostAsync($"{webapi}/api/Account/Login", paramsUri);
                        if (response.IsSuccessStatusCode)
                        {
                            var textResult = await response.Content.ReadAsStringAsync();
                            LoginResponse jsonResult = JsonConvert.DeserializeObject<LoginResponse>(textResult);

                            Session["Rol"] = jsonResult.data[0].tipousuario;
                            //asignamos los casos de VistaMolinosActiva para planta para saber si inicia en la vista de ppvc o molinos
                            switch (jsonResult.data[0].planta)
                            {
                                case 1:
                                    //si el usuario es AdmMolinos, asignamos VistaMolinosActiva como 1 para que entre por default a la vista molinos, o asignamos 0 para que entre a la vista ppvc
                                    Session["VistaMolinosActiva"] = (jsonResult.data[0].tipousuario == "AdmMolinos" || jsonResult.data[0].tipousuario == "Molinos" || jsonResult.data[0].tipousuario == "Operador") ? "1" : "0";
                                    break;
                                case 2:
                                    Session["VistaMolinosActiva"] = jsonResult.data[0].tipousuario == "AdmMolinos" ? "1" : "0";
                                    break;
                            }

                            Session["DateConection"] = DateTime.Now.ToString();
                            Session["UserId"] = jsonResult.data[0].empleadoid;
                            Session["Name"] = jsonResult.data[0].nombrecompleto;
                            Session["DateConection"] = DateTime.Now.ToString();
                            var x = Session["Name"].ToString();
                            if (jsonResult.data[0].planta == 2) {
                                Session["Planta"] = "335";
                            } else {
                                Session["Planta"] = "33";
                            }
                            var objResponse = new { status = 200, data = jsonResult };
                            var resultJson = Json(objResponse, JsonRequestBehavior.AllowGet);
                            return resultJson;
                        }
                        var objectResponse = new { status = 500, data = "Las credenciales son invalidas" };
                        var result = Json(objectResponse, JsonRequestBehavior.AllowGet);
                        return result;
                    }
                } else
                {
                    return Json(new { status = 500, response = "Los paramentros llegan vacios" });
                }
            } catch (Exception ex)
            {
                return Json(new { ex.Message }, JsonRequestBehavior.AllowGet);
            }
        }

        [HttpGet]
        public async Task<ActionResult> LogOut()
        {
            try
            {
                using (HttpClient http = new HttpClient())
                {
                    HttpRequestMessage request = new HttpRequestMessage(HttpMethod.Post, $"{webapi}/api/Account/LogOut");
                    request.Headers.Add("userId", Session["UserId"].ToString());

                    HttpResponseMessage response = await http.SendAsync(request);

                    if (response.IsSuccessStatusCode)
                    {
                        var textResult = await response.Content.ReadAsStringAsync();
                        var objectResponse = new { status = 200, data = textResult };
                        var result = Json(objectResponse, JsonRequestBehavior.AllowGet);
                        return result;
                    }
                    else
                    {
                        var objectResponse = new { status = 500, data = "Error del servidor" };
                        var result = Json(objectResponse, JsonRequestBehavior.AllowGet);
                        return result;
                    }
                }
                
            } catch(Exception ex)
            {
                return Json(new { ex.Message }, JsonRequestBehavior.AllowGet);
            }
        }
    }
}