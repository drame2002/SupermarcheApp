#include "serveur.h"
#include "../lib/httplib.h"
#include "json_helper.h"
#include <iostream>

static void setCors(httplib::Response& res) {
    res.set_header("Access-Control-Allow-Origin", "*");
    res.set_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.set_header("Access-Control-Allow-Headers", "Content-Type");
}

void Serveur::demarrer(Supermarche& sm, int port) {
    httplib::Server srv;

    // Preflight CORS
    srv.Options(".*", [](const httplib::Request&, httplib::Response& res) {
        setCors(res);
        res.status = 204;
    });

    // GET /api/etat
    srv.Get("/api/etat", [&](const httplib::Request&, httplib::Response& res) {
        try {
            json j = supermarcheToJson(sm);
            setCors(res);
            res.set_content(j.dump(), "application/json");
        } catch (const std::exception& e) {
            setCors(res);
            res.status = 500;
            res.set_content(json{{"erreur", e.what()}}.dump(), "application/json");
        }
    });

    // POST /api/client/ajouter
    srv.Post("/api/client/ajouter", [&](const httplib::Request& req, httplib::Response& res) {
        try {
            json body = json::parse(req.body);
            std::string nom = body.value("nom", "Inconnu");
            int nb = body.value("nbArticles", 0);
            sm.ajouterClient(nom, nb);
            json j = supermarcheToJson(sm);
            setCors(res);
            res.set_content(j.dump(), "application/json");
        } catch (const std::exception& e) {
            setCors(res);
            res.status = 400;
            res.set_content(json{{"erreur", e.what()}}.dump(), "application/json");
        }
    });

    // POST /api/caisse/ouvrir
    srv.Post("/api/caisse/ouvrir", [&](const httplib::Request& req, httplib::Response& res) {
        try {
            json body = json::parse(req.body);
            int numero = body.value("numero", -1);
            sm.ouvrirCaisse(numero);
            json j = supermarcheToJson(sm);
            setCors(res);
            res.set_content(j.dump(), "application/json");
        } catch (const std::exception& e) {
            setCors(res);
            res.status = 400;
            res.set_content(json{{"erreur", e.what()}}.dump(), "application/json");
        }
    });

    // POST /api/caisse/fermer
    srv.Post("/api/caisse/fermer", [&](const httplib::Request& req, httplib::Response& res) {
        try {
            json body = json::parse(req.body);
            int numero = body.value("numero", -1);
            sm.fermerCaisse(numero);
            json j = supermarcheToJson(sm);
            setCors(res);
            res.set_content(j.dump(), "application/json");
        } catch (const std::exception& e) {
            setCors(res);
            res.status = 400;
            res.set_content(json{{"erreur", e.what()}}.dump(), "application/json");
        }
    });

    // POST /api/caisse/servir
    srv.Post("/api/caisse/servir", [&](const httplib::Request& req, httplib::Response& res) {
        try {
            json body = json::parse(req.body);
            int numero = body.value("numero", -1);
            sm.servirClient(numero);
            json j = supermarcheToJson(sm);
            setCors(res);
            res.set_content(j.dump(), "application/json");
        } catch (const std::exception& e) {
            setCors(res);
            res.status = 400;
            res.set_content(json{{"erreur", e.what()}}.dump(), "application/json");
        }
    });

    // GET /api/stats
    srv.Get("/api/stats", [&](const httplib::Request&, httplib::Response& res) {
        try {
            json j = {
                {"totalServis", sm.getTotalClientsServis()}
            };
            setCors(res);
            res.set_content(j.dump(), "application/json");
        } catch (const std::exception& e) {
            setCors(res);
            res.status = 500;
            res.set_content(json{{"erreur", e.what()}}.dump(), "application/json");
        }
    });

    // Servir les fichiers statiques (index.html, style.css, app.js)
    srv.set_mount_point("/", "./web");

    std::cout << "Serveur demarre : http://localhost:" << port << std::endl;
    srv.listen("0.0.0.0", port);
}
