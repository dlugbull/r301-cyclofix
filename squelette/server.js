const express = require('express');
const cors = require('cors');
const path = require('path');
const swaggerJSDoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const journal = require('./middlewares/journal');
const { routeInconnue, gestionnaireErreurs } = require('./middlewares/erreurs');
const routesAuth = require('./routes/auth.routes');
const routesPages = require('./routes/pages.routes');

const app = express();
const PORT = process.env.PORT || 3000;
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET doit être configuré.');
}
if (!process.env.JETON_ADMIN) {
    throw new Error('JETON_ADMIN doit être configuré.');
}

const swaggerSpec = swaggerJSDoc({
    definition: {
        openapi: '3.0.0',
        info: {title: "Cyclo'Fix API", version: '1.0.0'},
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                    description: 'Saisir le jeton de session client reçu à la création du compte ou à la connexion.'
                },
                comptoirAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    description: 'Saisir la clé comptoir configurée sur le serveur dans JETON_ADMIN.'
                }
            }
        }
    },
    apis: [path.join(__dirname, 'routes/*.js')]
});

app.use(journal);
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());
app.use(express.urlencoded({extended: false}));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    swaggerOptions: {tryItOutEnabled: true}
}));
app.use('/api/auth', routesAuth);
app.use('/', routesPages);

app.use(routeInconnue);
app.use(gestionnaireErreurs);

app.listen(PORT, () => {
    console.log(`Cyclo'Fix sur http://localhost:${PORT}`);
});