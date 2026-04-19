#pragma once
#include "supermarche.h"

class Serveur {
public:
    void demarrer(Supermarche& sm, int port = 8080);
};
