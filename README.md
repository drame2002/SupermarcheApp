# SupermarcheApp — Système de gestion de caisse

Projet de fin d'année | Licence 2 Informatique | Groupe ISI | 2024-2025

## Présentation

Application C++ de gestion de caisses de supermarché.  
Le serveur C++ (port 8080) expose une API JSON consommée par une interface HTML/JS ouverte dans le navigateur.  
Les clients sont automatiquement orientés vers la caisse la moins chargée (ou la caisse express si ≤ 10 articles).

## Membres du groupe

| Prénom | Nom | Matricule |
|--------|-----|-----------|
| ...    | ... | ...       |

## Prérequis

- `g++` ≥ 9 (C++17)
- `make`
- `git`
- Bibliothèques header-only : **cpp-httplib** (`httplib.h`) et **nlohmann/json** (`json.hpp`)

## Installation

```bash
# 1. Cloner le dépôt
git clone https://github.com/[groupe]/SupermarcheApp.git
cd SupermarcheApp

# 2. Télécharger les bibliothèques dans lib/
mkdir -p lib
curl -L https://raw.githubusercontent.com/yhirose/cpp-httplib/master/httplib.h -o lib/httplib.h
curl -L https://github.com/nlohmann/json/releases/latest/download/json.hpp -o lib/json.hpp

# 3. Compiler
make
```

## Lancement

```bash
make run
# Puis ouvrir http://localhost:8080/ dans Chrome ou Firefox
```

## Fonctionnalités

| Ref | Fonctionnalité |
|-----|---------------|
| F01 | Ouvrir / fermer des caisses |
| F02 | Ajouter un client → orienté vers la caisse la moins chargée |
| F03 | Caisse express automatique (≤ 10 articles) |
| F04 | Servir le premier client d'une caisse |
| F05 | Statistiques en temps réel (clients, temps d'attente) |
| F06 | Interface navigateur (Fetch API, sans rechargement) |
| F07 | Échange JSON entre serveur C++ et client JS |

### Bonus implémentés

- **Alerte visuelle** si une file dépasse 5 clients (carte clignotante rouge)
- **Indicateur de connexion** serveur en temps réel dans le header

## Structure du projet

```
SupermarcheApp/
├── lib/            # httplib.h + json.hpp (non versionnés)
├── src/            # Code C++ (classes + serveur)
├── web/            # Interface (index.html, style.css, app.js)
├── Makefile
├── README.md
└── .gitignore
```

## Tests rapides (curl)

```bash
# État des caisses
curl http://localhost:8080/api/etat

# Ajouter un client
curl -X POST http://localhost:8080/api/client/ajouter \
  -H 'Content-Type: application/json' \
  -d '{"nom":"Fatou","nbArticles":5}'

# Servir le premier client de la caisse 1
curl -X POST http://localhost:8080/api/caisse/servir \
  -H 'Content-Type: application/json' \
  -d '{"numero":1}'
```
