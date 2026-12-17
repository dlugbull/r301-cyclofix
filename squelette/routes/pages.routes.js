const express = require('express');

const router = express.Router();

router.get('/', (req, res) => res.render('accueil', {title: "Cyclo'Fix — Accueil"}));
router.get('/inscription', (req, res) => res.render('inscription', {title: 'Créer un compte'}));
router.get('/connexion', (req, res) => res.render('connexion', {title: 'Se connecter'}));
router.get('/compte', (req, res) => res.render('compte', {title: 'Mon compte'}));
router.get('/changer-mot-de-passe', (req, res) => res.render('changer-mot-de-passe', {title: 'Changer mon mot de passe'}));
router.get('/mot-de-passe-oublie', (req, res) => res.render('mot-de-passe-oublie', {title: 'Mot de passe oublié'}));
router.get('/reinitialiser-mot-de-passe', (req, res) => res.render('reinitialiser-mot-de-passe', {title: 'Réinitialiser mon mot de passe'}));

module.exports = router;
