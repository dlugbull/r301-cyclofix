const authService = require('../services/auth.service');
const ErreurHttp = require('../utils/erreur-http')

// POST /api/auth/create
function creerCompte(req, res, next) {
    const {login, password, nom, prenom, email} = req.body || {};
    if (!login || !password || !nom || !prenom || !email){
        throw new ErreurHttp(400, 'CHAMP_MANQUANT', 'Tous les champs sont requis');
    }
    if (password.length<10 || !/\d/.test(password)) throw new ErreurHttp(400, "PASSWORD_INVALIDE", "Le mot de passe est invalide");

    authService.creerCompte(login, password, nom, prenom, email.toLowerCase())
        .then((log) => res.status(201).json(log))
        .catch(next);
}

// GET /api/auth/login
function connecter (req, res, next){
    const {login, password} = req.body || {};
    if (!login || !password) throw new ErreurHttp(400, 'CHAMP_MANQUANT', 'Tous les champs sont requis');
    authService.connecter(login, password)
        .then((log) => res.status(200).json(log))
        .catch(next);
}


// GET /api/auth/logout
function deconnecter(req, res, next){
    cookieStore.delete('token'); //MAYBE ??
    //TODO
}

// PATCH /api/auth/:id/changepassword
function modifierPassword(req, res, next){
    const password = req.body;
    const id = Number(req.params.id);
    if (!password) throw new ErreurHttp(400, 'CHAMP_MANQUANT', 'Tous les champs sont requis');

    //TODO
}

module.exports = {creerCompte, connecter, deconnecter, modifierPassword}