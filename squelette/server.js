const express = require('express');
const cors = require('cors');
const journal = require('./middlewares/journal');
const { routeInconnue, gestionnaireErreurs } = require('./middlewares/erreurs');
const routesAuth = require('./routes/auth.routes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(journal);
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.use('/api/auth', routesAuth);

app.use(routeInconnue);
app.use(gestionnaireErreurs);

app.listen(PORT, () => {
    console.log(`Cyclo'Fix sur http://localhost:${PORT}`);
});