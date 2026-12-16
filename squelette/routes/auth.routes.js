const express = require('express');
const authController = require('../controllers/auth.controller');
const verifierSession = require('../middlewares/session');
const router = express.Router();

router.post('/create', authController.creerCompte); // POST /api/auth/create
router.get('/login', authController.connecter);
router.get('/logout', verifierSession, authController.deconnecter); // GET /api/auth/logout
router.patch('/:id/changePassword', verifierSession, authController.modifierPassword);
router.post('/forgotPassword', authController.motDePasseOublie);


module.exports = router;