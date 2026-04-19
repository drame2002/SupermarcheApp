#include "caisse.h"

Caisse::Caisse(int numero, bool estExpress)
    : numero(numero), ouvert(true), express(estExpress) {}

void Caisse::ajouterClient(const Client& c) {
    if (!ouvert)
        throw std::runtime_error("Caisse " + std::to_string(numero) + " est fermee.");
    file.push(c);
}

Client Caisse::servirClient() {
    if (file.empty())
        throw std::runtime_error("Caisse " + std::to_string(numero) + " : aucun client en attente.");
    Client c = file.front();
    file.pop();
    return c;
}

bool Caisse::estVide() const { return file.empty(); }

int Caisse::getTailleFile() const { return (int)file.size(); }

int Caisse::getTempsAttente() const {
    // 5 secondes par article pour chaque client dans la file
    std::queue<Client> tmp = file;
    int total = 0;
    while (!tmp.empty()) {
        total += tmp.front().getNbArticles() * 5;
        tmp.pop();
    }
    return total;
}

bool Caisse::estOuverte() const { return ouvert; }

bool Caisse::isExpress() const { return express; }

int Caisse::getNumero() const { return numero; }

void Caisse::ouvrir() { ouvert = true; }

void Caisse::fermer() {
    if (!file.empty())
        throw std::runtime_error("Caisse " + std::to_string(numero) + " : impossible de fermer, file non vide.");
    if (express)
        throw std::runtime_error("La caisse express ne peut pas etre fermee.");
    ouvert = false;
}
