const authService = require('../services/auth.service');
const ErreurHttp = require('../utils/erreur-http')

// POST /api/auth/create
function creerCompte(req, res, next) {
    const {password, nom, prenom, email} = req.body || {};
    if (!password || !nom || !prenom || typeof email !== 'string' || !email.trim()){
        throw new ErreurHttp(400, 'CHAMP_MANQUANT', 'Tous les champs sont requis');
    }
    if (password.length<10 || !/\d/.test(password)) throw new ErreurHttp(400, "PASSWORD_INVALIDE", "Le mot de passe est invalide");

    authService.creerCompte(password, nom, prenom, email.trim().toLowerCase())
        .then((log) => res.status(201).json(log))
        .catch(next);
}

function connecter (req, res, next){
    const {email, password} = req.body || {};
    if (typeof email !== 'string' || !email.trim() || !password) {
        throw new ErreurHttp(400, 'CHAMP_MANQUANT', 'Tous les champs sont requis');
    }
    authService.connecter(email.trim().toLowerCase(), password)
        .then((log) => res.status(200).json(log))
        .catch(next);
}


// GET /api/auth/logout
function deconnecter(req, res, next){
    authService.deconnecter(req.auth)
        .then(() => res.status(200).json({message: 'Vous êtes déconnecté.'}))
        .catch(next);
}

// PATCH /api/auth/:id/changePassword
function modifierPassword(req, res, next){
    const {currentPassword, newPassword, confirmPassword} = req.body || {};
    const id = Number(req.params.id);
    if (![currentPassword, newPassword, confirmPassword].every(value => typeof value === 'string' && value)) {
        throw new ErreurHttp(400, 'CHAMP_MANQUANT', 'Tous les champs sont requis');
    }
    if (!Number.isInteger(id) || id <= 0) throw new ErreurHttp(400, 'ID_INVALIDE', 'Identifiant client invalide.');
    if (newPassword.length < 10 || !/\d/.test(newPassword)) {
        throw new ErreurHttp(400, 'PASSWORD_INVALIDE', 'Le mot de passe doit contenir au moins 10 caractères et un chiffre.');
    }
    if (newPassword !== confirmPassword) {
        throw new ErreurHttp(400, 'PASSWORD_DIFFERENT', 'Les mots de passe ne correspondent pas.');
    }
    if (req.auth.userId !== id) {
        throw new ErreurHttp(403, 'ACCES_INTERDIT', 'Vous ne pouvez modifier que votre propre mot de passe.');
    }

    authService.modifierPassword(id, currentPassword, newPassword, req.auth.jti)
        .then(() => res.status(200).json({message: 'Mot de passe modifié.'}))
        .catch(next);
}

// POST /api/auth/forgotPassword
function motDePasseOublie(req, res, next){
    const {email} = req.body || {};
    if (typeof email !== 'string' || !email.trim()) {
        throw new ErreurHttp(400, 'CHAMP_MANQUANT', 'L’adresse email est requise.');
    }

    authService.demanderReinitialisation(email.trim().toLowerCase())
        .then(() => res.status(200).json({
            message: 'Si un compte existe avec cet email, un code a été créé. Appelez-nous au 03 84 00 00 00.'
        }))
        .catch(next);
}

module.exports = {creerCompte, connecter, deconnecter, modifierPassword, motDePasseOublie}