#include <iostream>
#include "supermarche.h"
#include "serveur.h"

int main() {
    Supermarche sm;
    sm.initialiser(3); // 3 caisses ordinaires + 1 express

    Serveur serveur;
    serveur.demarrer(sm, 8080);

    return 0;
}
