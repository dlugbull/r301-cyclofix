async function requeteApi(url, options = {}) {
    const response = await fetch(url, {
        credentials: 'same-origin',
        ...options
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.erreur?.message || 'Une erreur est survenue. Réessayez.');
    }
    return data;
}

function afficherMessage(element, texte, erreur = false) {
    if (!element) return;
    element.textContent = texte;
    element.hidden = false;
    element.classList.toggle('is-error', erreur);
    element.classList.toggle('is-success', !erreur);
}

function formulaireEncode(formulaire) {
    return new URLSearchParams(new FormData(formulaire)).toString();
}

async function envoyerFormulaire(formulaire, url, method = 'POST') {
    return requeteApi(url, {
        method,
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: formulaireEncode(formulaire)
    });
}

async function obtenirProfil() {
    return requeteApi('/api/auth/me');
}

async function initialiserNavigation() {
    const liensAnonymes = document.querySelectorAll('[data-anonyme]');
    const liensConnectes = document.querySelectorAll('[data-connecte]');
    try {
        await obtenirProfil();
        liensAnonymes.forEach(lien => { lien.hidden = true; });
        liensConnectes.forEach(lien => { lien.hidden = false; });
    } catch {
        liensAnonymes.forEach(lien => { lien.hidden = false; });
        liensConnectes.forEach(lien => { lien.hidden = true; });
    }
}

function redirigerConnexion() {
    window.location.assign('/connexion');
}

function initialiserInscription() {
    const formulaire = document.querySelector('[data-form="inscription"]');
    if (!formulaire) return;
    formulaire.addEventListener('submit', async event => {
        event.preventDefault();
        const message = formulaire.querySelector('.form-message');
        try {
            await envoyerFormulaire(formulaire, '/api/auth/create');
            window.location.assign('/compte');
        } catch (error) {
            afficherMessage(message, error.message, true);
        }
    });
}

function initialiserConnexion() {
    const formulaire = document.querySelector('[data-form="connexion"]');
    const messageQuery = document.querySelector('[data-query-message]');
    const texteQuery = new URLSearchParams(window.location.search).get('message');
    if (texteQuery && messageQuery) {
        messageQuery.textContent = texteQuery;
        messageQuery.hidden = false;
    }
    if (!formulaire) return;
    formulaire.addEventListener('submit', async event => {
        event.preventDefault();
        const message = formulaire.querySelector('.form-message');
        try {
            await envoyerFormulaire(formulaire, '/api/auth/login');
            window.location.assign('/compte');
        } catch (error) {
            afficherMessage(message, error.message, true);
        }
    });
}

function initialiserCompte() {
    const section = document.querySelector('[data-profile]');
    if (!section) return;
    const message = section.querySelector('[data-profile-message]');
    const liste = section.querySelector('.profile-list');
    const actions = section.querySelector('[data-profile-actions]');

    obtenirProfil().then(profil => {
        document.querySelectorAll('[data-profile-first-name]').forEach(element => {
            element.textContent = `${profil.prenom} !`;
        });
        section.querySelector('[data-profile-first-name-value]').textContent = profil.prenom;
        section.querySelector('[data-profile-last-name]').textContent = profil.nom;
        section.querySelector('[data-profile-email]').textContent = profil.email;
        section.querySelector('[data-profile-created]').textContent = new Intl.DateTimeFormat('fr-FR', {
            dateStyle: 'long'
        }).format(new Date(profil.date_ajout));
        message.hidden = true;
        liste.hidden = false;
        actions.hidden = false;
    }).catch(() => {
        window.location.assign('/connexion?message=' + encodeURIComponent('Veuillez vous connecter pour accéder à votre compte.'));
    });
}

function initialiserChangementMotDePasse() {
    const formulaire = document.querySelector('[data-form="changer-mot-de-passe"]');
    if (!formulaire) return;
    const message = formulaire.querySelector('.form-message');
    obtenirProfil().then(profil => {
        formulaire.addEventListener('submit', async event => {
            event.preventDefault();
            try {
                await envoyerFormulaire(formulaire, `/api/auth/${profil.id}/changePassword`, 'PATCH');
                formulaire.reset();
                afficherMessage(message, 'Votre mot de passe a été changé.');
            } catch (error) {
                afficherMessage(message, error.message, true);
            }
        });
    }).catch(redirigerConnexion);
}

function initialiserOubliMotDePasse() {
    const formulaire = document.querySelector('[data-form="mot-de-passe-oublie"]');
    if (!formulaire) return;
    formulaire.addEventListener('submit', async event => {
        event.preventDefault();
        const message = formulaire.querySelector('.form-message');
        try {
            const result = await envoyerFormulaire(formulaire, '/api/auth/forgotPassword');
            afficherMessage(message, result.message);
        } catch (error) {
            afficherMessage(message, error.message, true);
        }
    });
}

function initialiserReinitialisation() {
    const formulaire = document.querySelector('[data-form="reinitialiser-mot-de-passe"]');
    if (!formulaire) return;
    formulaire.addEventListener('submit', async event => {
        event.preventDefault();
        const message = formulaire.querySelector('.form-message');
        try {
            const result = await envoyerFormulaire(formulaire, '/api/auth/resetPassword');
            window.location.assign('/connexion?message=' + encodeURIComponent(result.message));
        } catch (error) {
            afficherMessage(message, error.message, true);
        }
    });
}

function initialiserDeconnexion() {
    document.querySelectorAll('[data-deconnexion]').forEach(bouton => {
        bouton.addEventListener('click', async () => {
            bouton.disabled = true;
            try {
                await requeteApi('/api/auth/logout');
                window.location.assign('/connexion?message=' + encodeURIComponent('Vous êtes déconnecté.'));
            } catch (error) {
                bouton.disabled = false;
                const message = document.querySelector('[data-profile-message]') ||
                    document.querySelector('.form-message');
                afficherMessage(message, error.message, true);
            }
        });
    });
}

initialiserNavigation();
initialiserInscription();
initialiserConnexion();
initialiserCompte();
initialiserChangementMotDePasse();
initialiserOubliMotDePasse();
initialiserReinitialisation();
initialiserDeconnexion();
