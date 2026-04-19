#include "client.h"
#include <sstream>
#include <cstring>

Client::Client(int id, const std::string& nom, int nbArticles)
    : id(id), nom(nom), nbArticles(nbArticles), tempsArrivee(time(nullptr)) {}

int Client::getId() const { return id; }
std::string Client::getNom() const { return nom; }
int Client::getNbArticles() const { return nbArticles; }
time_t Client::getTempsArrivee() const { return tempsArrivee; }

std::string Client::toString() const {
    char buf[64];
    struct tm* tm_info = localtime(&tempsArrivee);
    strftime(buf, sizeof(buf), "%H:%M:%S", tm_info);
    std::ostringstream oss;
    oss << "[Client #" << id << "] " << nom
        << " | " << nbArticles << " article(s)"
        << " | Arrive a " << buf;
    return oss.str();
}
