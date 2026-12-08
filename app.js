// Imports express
import express from 'express';

// Imports mysql2
import mysql2 from 'mysql2';

// Imports .env
import dotenv from 'dotenv';
dotenv.config();

// Imports express-session
import session from 'express-session';

// Express Application
const app = express();

const PORT = 3008;

// Connection Pool
const pool = mysql2.createPool({
    // These values come from the .env file
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    dateStrings: true
}).promise();

// Serve CSS, scripts, and images from the public folder
app.use(express.static('public'));

// Read submitted form data into req.body
app.use(express.urlencoded({extended: true}));

// Set EJS as the view engine
app.set('view engine', 'ejs');

// Session Middleware
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 }
}));

app.use((req, res, next) => {
    res.locals.isAdmin = req.session.loggedIn || false;
    next();
});

// requiredLogin Middleware
function requireLogin(req, res, next) {
    if (req.session.loggedIn) {
        res.set('Cache-Control', 'no-store');
        next();
    } else {
        res.redirect('/login');
    }
}

app.get('/', async (req, res) => {
    try {
        const [jobs] = await pool.query(
            `SELECT * FROM active_postings
             WHERE exp >= CURDATE()
             ORDER BY id DESC`
        );
        const [trades] = await pool.query(
            `SELECT trade FROM valid_trades
             ORDER BY trade ASC`
        );
        res.render('home', { jobs, trades });
    } catch (err) {
        console.error('Error loading jobs:', err);
        res.status(500).send('Sorry, we could not load the job listings. Please try again later.');
    }
});

// Add a route for the login page
app.get('/login', (req, res) => {
    res.render('login', { error: null, username:'' });
})

// Processes And Verifies The Login
app.post('/login', (req, res) => {
    
    const username = req.body.username;
    const password = req.body.password;

    if (!username || !password) {
        return res.render('login', {
            error: 'Please enter both a username and a password.',
            username: username || ''
        });
    }

    if (username === process.env.ADMIN_USER &&
        password === process.env.ADMIN_PASSWORD) {

            req.session.loggedIn = true;
            res.redirect('/add-job');
    } else {
        res.render('login', { error: 'Invalid username or password', 
            username: username
        });
    }
});

// Ends Session And Sents User Back To Home Page
app.get('/logout', (req, res) => {
    req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.redirect('/');
    });
});

// Render the add-job page
app.get('/add-job', requireLogin, async(req, res) => {
    const [trades] = await pool.query(
            `SELECT trade FROM valid_trades
             ORDER BY trade ASC`
        );
    res.render('add-job', { trades });
});

// Render the confirmation page with the list of jobs
app.get('/confirm', requireLogin, (req, res) => {
    res.redirect('/add-job');
});

// Save the submitted job with a timestamp, then show the confirmation page
app.post('/submit-job', requireLogin, async(req, res) => {
    try {
        const job = req.body;

        const sql = `INSERT INTO active_postings 
                     (jobTitle, company, trade, location, type, hours, exp, appLink) 
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;


        // Create an array of parameters for each ? placeholder in order
        const params = [
            job.title,
            job.company,
            job.tradeArea,
            job.location,
            job.jobType,
            job.hourType || null,
            job.expirationDate,
            job.applicationUrl
        ];


        // Execute the query with the parameters
        const [result] = await pool.execute(sql, params);

        res.render('confirm', { job });
        //const [jobs] = await pool.query('SELECT * FROM active_postings');
        //res.render('confirm', {jobs});

    } catch(err) {
        // If ANYTHING goes wrong, this runs
        console.error('Error inserting submission:', err);
        res.status(500).send('Sorry, we could not save your job listing. Please go back and try again.');
    }
});

// Jobs Route
app.get('/jobs', async (req, res) => {
    // Returns A Query With The Necessary Data
    try {
        const [jobs] = await pool.query(
            `SELECT * FROM active_postings
            WHERE exp >= CURDATE()
            ORDER BY timestamp DESC, id ASC`
        );
        const [trades] = await pool.query(
            `SELECT trade FROM valid_trades
             ORDER BY trade ASC`
        );
        res.render('jobs', { jobs, trades });
    } catch (err) {
        // Returns Error
        console.error('Error loading jobs:', err);
        res.status(500).send('Sorry, we could not load the job listings. Please try again later.');
    }
});

// Starts Server From Port
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});