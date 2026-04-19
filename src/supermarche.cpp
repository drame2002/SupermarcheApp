#include "supermarche.h"
#include <stdexcept>
#include <climits>

Supermarche::Supermarche() : compteurId(1), totalServis(0) {}

void Supermarche::initialiser(int nbCaisses) {
    caisses.clear();
    compteurId = 1;
    totalServis = 0;
    // Caisse express toujours en premier (numero 0)
    caisses.emplace_back(0, true);
    // Caisses ordinaires
    for (int i = 1; i <= nbCaisses; ++i)
        caisses.emplace_back(i, false);
}

void Supermarche::ouvrirCaisse(int numero) {
    for (auto& c : caisses)
        if (c.getNumero() == numero) { c.ouvrir(); return; }
    throw std::runtime_error("Caisse " + std::to_string(numero) + " introuvable.");
}

void Supermarche::fermerCaisse(int numero) {
    for (auto& c : caisses)
        if (c.getNumero() == numero) { c.fermer(); return; }
    throw std::runtime_error("Caisse " + std::to_string(numero) + " introuvable.");
}

void Supermarche::ajouterClient(const std::string& nom, int nbArticles) {
    if (nbArticles <= 0)
        throw std::runtime_error("Le nombre d'articles doit etre positif.");
    Client client(compteurId++, nom, nbArticles);
    choisirCaisse(nbArticles).ajouterClient(client);
}

void Supermarche::servirClient(int numeroCaisse) {
    for (auto& c : caisses) {
        if (c.getNumero() == numeroCaisse) {
            c.servirClient();
            totalServis++;
            return;
        }
    }
    throw std::runtime_error("Caisse " + std::to_string(numeroCaisse) + " introuvable.");
}

std::vector<Caisse>& Supermarche::getCaisses() { return caisses; }

int Supermarche::getTotalClientsServis() const { return totalServis; }

Caisse& Supermarche::choisirCaisse(int nbArticles) {
    // Express si <= 10 articles
    if (nbArticles <= 10) {
        for (auto& c : caisses)
            if (c.isExpress() && c.estOuverte()) return c;
    }
    // Sinon la caisse ordinaire ouverte la moins chargee
    Caisse* meilleure = nullptr;
    int minFile = INT_MAX;
    for (auto& c : caisses) {
        if (!c.isExpress() && c.estOuverte() && c.getTailleFile() < minFile) {
            minFile = c.getTailleFile();
            meilleure = &c;
        }
    }
    if (!meilleure)
        throw std::runtime_error("Aucune caisse ordinaire ouverte disponible.");
    return *meilleure;
}
