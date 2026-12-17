const authService = require('../services/auth.service');
const ErreurHttp = require('../utils/erreur-http')

const COOKIE_SESSION = 'cyclofix_session';
const OPTIONS_COOKIE_SESSION = {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 2 * 60 * 60 * 1000,
    path: '/'
};

function validerNouveauMotDePasse(nouveauMotDePasse, confirmationMotDePasse) {
    if (typeof nouveauMotDePasse !== 'string' || typeof confirmationMotDePasse !== 'string' ||
        !nouveauMotDePasse || !confirmationMotDePasse) {
        throw new ErreurHttp(400, 'CHAMP_MANQUANT', 'Tous les champs sont requis');
    }
    if (nouveauMotDePasse.length < 10 || !/\d/.test(nouveauMotDePasse)) {
        throw new ErreurHttp(400, 'PASSWORD_INVALIDE', 'Le mot de passe doit contenir au moins 10 caractères et un chiffre.');
    }
    if (nouveauMotDePasse !== confirmationMotDePasse) {
        throw new ErreurHttp(400, 'PASSWORD_DIFFERENT', 'Les mots de passe ne correspondent pas.');
    }
}

// POST /api/auth/create
function creerCompte(req, res, next) {
    const {password, confirmPassword, nom, prenom, email} = req.body || {};
    if (typeof password !== 'string' || !password ||
        typeof confirmPassword !== 'string' || !confirmPassword ||
        typeof nom !== 'string' || !nom.trim() ||
        typeof prenom !== 'string' || !prenom.trim() ||
        typeof email !== 'string' || !email.trim()){
        throw new ErreurHttp(400, 'CHAMP_MANQUANT', 'Tous les champs sont requis');
    }
    validerNouveauMotDePasse(password, confirmPassword);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        throw new ErreurHttp(400, 'EMAIL_INVALIDE', 'L’adresse email est invalide.');
    }

    authService.creerCompte(password, nom.trim(), prenom.trim(), email.trim().toLowerCase())
        .then((log) => {
            res.cookie(COOKIE_SESSION, log.token, OPTIONS_COOKIE_SESSION);
            res.status(201).json(log);
        })
        .catch(next);
}

function connecter (req, res, next){
    const {email, password} = req.body || {};
    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
        throw new ErreurHttp(400, 'CHAMP_MANQUANT', 'Tous les champs sont requis');
    }
    authService.connecter(email.trim().toLowerCase(), password)
        .then((log) => {
            res.cookie(COOKIE_SESSION, log.token, OPTIONS_COOKIE_SESSION);
            res.status(200).json(log);
        })
        .catch(next);
}

// GET /api/auth/me
function obtenirProfil(req, res, next) {
    authService.obtenirProfil(req.auth.userId)
        .then((profil) => res.status(200).json(profil))
        .catch(next);
}


// GET /api/auth/logout
function deconnecter(req, res, next){
    authService.deconnecter(req.auth)
        .then(() => {
            res.clearCookie(COOKIE_SESSION, {
                httpOnly: true,
                sameSite: 'strict',
                secure: process.env.NODE_ENV === 'production',
                path: '/'
            });
            res.status(200).json({message: 'Vous êtes déconnecté.'});
        })
        .catch(next);
}

// PATCH /api/auth/:id/changePassword
function modifierPassword(req, res, next){
    const {currentPassword, newPassword, confirmPassword} = req.body || {};
    const id = Number(req.params.id);
    if (typeof currentPassword !== 'string' || !currentPassword) {
        throw new ErreurHttp(400, 'CHAMP_MANQUANT', 'Tous les champs sont requis');
    }
    if (!Number.isInteger(id) || id <= 0) throw new ErreurHttp(400, 'ID_INVALIDE', 'Identifiant client invalide.');
    validerNouveauMotDePasse(newPassword, confirmPassword);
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

// POST /api/auth/forgotPassword/code
function obtenirCodeReinitialisation(req, res, next) {
    const {email} = req.body || {};
    if (typeof email !== 'string' || !email.trim()) {
        throw new ErreurHttp(400, 'CHAMP_MANQUANT', 'L’adresse email est requise.');
    }

    authService.obtenirCodeReinitialisation(email.trim().toLowerCase())
        .then((code) => res.status(200).json(code))
        .catch(next);
}

// POST /api/auth/resetPassword
function reinitialiserMotDePasse(req, res, next) {
    const {email, code, newPassword, confirmPassword} = req.body || {};
    if (typeof email !== 'string' || !email.trim() || typeof code !== 'string' || !code) {
        throw new ErreurHttp(400, 'CHAMP_MANQUANT', 'Une adresse email et un code sont requis.');
    }
    validerNouveauMotDePasse(newPassword, confirmPassword);

    authService.reinitialiserMotDePasse(email.trim().toLowerCase(), code, newPassword)
        .then(() => {
            res.clearCookie(COOKIE_SESSION, {
                httpOnly: true,
                sameSite: 'strict',
                secure: process.env.NODE_ENV === 'production',
                path: '/'
            });
            res.status(200).json({message: 'Mot de passe changé, connectez-vous.'});
        })
        .catch(next);
}

module.exports = {
    creerCompte,
    connecter,
    obtenirProfil,
    deconnecter,
    modifierPassword,
    motDePasseOublie,
    obtenirCodeReinitialisation,
    reinitialiserMotDePasse
}