const express = require('express');
const authController = require('../controllers/auth.controller');
const router = express.Router();

router.post('/create', authController.creerCompte); // POST /api/auth/create
router.get('/login', authController.connecter); // GET /api/auth/login
router.get('/logout', authController.deconnecter); // GET /api/auth/logout
router.patch('/changepassword', authController.modifierPassword); // PATCH /api/auth/changepassword


module.exports = router;