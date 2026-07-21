const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

dotenv.config();

const uri = process.env.MONGOBD_URI;
const app = express();
const port = process.env.PORT || 7000;

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

app.use(express.json());

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    const db = client.db('hirejobs');
    const jobsCollections = db.collection('jobs');
    const companiesCollections = db.collection('companies');
    const applicationsCollections = db.collection('applications');
    const planCollections = db.collection('plans');
    const subscriptionCollections = db.collection('subscriptions');
    const usersCollections = db.collection('user');

    // GET users
    app.get('/api/users', async (req, res) => {
      const users = await usersCollections.find().toArray();
      res.send(users || []);
    });

    // GET jobs
    app.get('/api/jobs', async (req, res) => {
      const query = {};
      if (req.query.companyId) {
        query.companyId = req.query.companyId;
      }
      if (req.query.status) {
        query.status = req.query.status;
      }
      const jobs = await jobsCollections.find(query).toArray();
      res.send(jobs);
    });

    // GET job by id
    app.get('/api/jobs/:id', async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const job = await jobsCollections.findOne(query);
      res.send(job);
    });

    // POST jobs
    app.post('/api/jobs', async (req, res) => {
      try {
        const job = req.body;
        const newJob = {
          ...job,
          createdTime: new Date(),
        };
        const result = await jobsCollections.insertOne(newJob);
        res.status(201).send(result);
      } catch (err) {
        res.status(500).send({ error: 'Failed to insert job' });
      }
    });

    // Companies related API
    // POST companies
    app.post('/api/companies', async (req, res) => {
      const company = req.body;
      const newCompany = {
        ...company,
        createdTime: new Date(),
      };
      const result = await companiesCollections.insertOne(newCompany);
      res.send(result);
    });

    // GET companies (Simple way)
    //  app.get('/api/companies', async (req, res) => {
    //    const result = await companiesCollections.find().toArray();
    //    res.json(result || {});
    //  });

    // GET companies ( Fokira join / aggrigation )
     app.get('/api/companies', async (req, res) => {
       const companies = await companiesCollections.find().toArray();

       for (const company of companies) {
         const filter = {
           companyId: company._id.toString()
         }
         const jobcount = await jobsCollections.countDocuments(filter)
         company.jobcount = jobcount
         
         if (company.recruiterId) {
           let recruiter = await usersCollections.findOne({ _id: company.recruiterId });
           if (!recruiter && ObjectId.isValid(company.recruiterId)) {
             recruiter = await usersCollections.findOne({ _id: new ObjectId(company.recruiterId) });
           }
           if (recruiter) {
             company.recruiterEmail = recruiter.email;
           }
         }
       }

       res.json(companies || {});
     });

    // GET Company by recruiterId
    app.get('/api/my/companies', async (req, res) => {
      const query = {};
      if (req.query.recruiterId) {
        query.recruiterId = req.query.recruiterId;
      }
      const result = await companiesCollections.find(query).toArray();
      res.status(200).json(result || {});
    });

    // UPDATE company status
    app.patch('/api/companies/:id', async (req, res) => {
      const id = req.params.id;
      const updatedCompany = req.body;
      const filter = { _id: new ObjectId(id) };
      const updateDocument = {
        $set: {
          status: updatedCompany.status,
        },
      };
      const result = await companiesCollections.updateOne(
        filter,
        updateDocument,
      );
      res.json(result);
    });

    // Applicatoions related API
    // GET applications
    app.get('/api/applications', async (req, res) => {
      const query = {};
      if (req.query.applicantId) {
        query.applicantId = req.query.applicantId;
      }
      if (req.query.jobId) {
        query.jobId = req.query.jobId;
      }
      const applications = await applicationsCollections.find(query).toArray();
      res.send(applications);
    });

    // POST applications
    app.post('/api/applications', async (req, res) => {
      const application = req.body;
      const newApplication = {
        ...application,
        createdTime: new Date(),
      };
      const result = await applicationsCollections.insertOne(newApplication);
      res.send(result);
    });

    // Plans related API
    // GET plans
    app.get('/api/plans', async (req, res) => {
      const query = {};
      if (req.query.plan_id) {
        query.id = req.query.plan_id;
      }
      const plans = await planCollections.findOne(query);
      res.send(plans || {});
    });

    // Subscriptions related API
    // POST & UPDATE subscriptions
    app.post('/api/subscriptions', async (req, res) => {
      const data = req.body;
      const newSubscription = {
        ...data,
        createdTime: new Date(),
      };
      const result = await subscriptionCollections.insertOne(newSubscription);

      // UPDATE subscription

      const filter = { email: data.email };
      const updateDocument = {
        $set: {
          plan: data.planId,
        },
      };
      const updateResult = await usersCollections.updateOne(
        filter,
        updateDocument,
      );
      res.send({ subscriptionResult: result, updateResult });
    });

    console.log('Successfully connected to MongoDB!');
  } finally {
    // await client.close();
  }
}

run().catch(console.dir);

app.get('/', (req, res) => {
  res.send('This is home page of client server.');
});

app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
