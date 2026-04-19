#pragma once
#include "../lib/json.hpp"
#include "caisse.h"
#include "supermarche.h"

using json = nlohmann::json;

inline json caisseToJson(const Caisse& c) {
    return {
        {"numero",      c.getNumero()},
        {"ouverte",     c.estOuverte()},
        {"express",     c.isExpress()},
        {"nbClients",   c.getTailleFile()},
        {"tempsAttente",c.getTempsAttente()}
    };
}

inline json supermarcheToJson(Supermarche& s) {
    json caisses = json::array();
    for (const auto& c : s.getCaisses())
        caisses.push_back(caisseToJson(c));
    return {
        {"caisses",     caisses},
        {"totalServis", s.getTotalClientsServis()}
    };
}
