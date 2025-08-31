// server.js
const path = require("path");
const fs = require("fs");
const express = require("express");
const soap = require("soap");
const doctors = require("./doctors");

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON for proxy routes
app.use(express.json());

// Very naive in-memory appointment store: { `${doctorId}|${yyyy-mm-dd}`: count }
const counters = Object.create(null);

function ymdToWeekday(ymd) {
  // ymd is expected as 'YYYY-MM-DD'
  const d = new Date(ymd + "T00:00:00Z");
  return d.getUTCDay(); // 0=Sun ... 6=Sat
}

// SOAP service impl
const service = {
  ClinicService: {
    ClinicPort: {
      // bookAppointment(Patient patient, string doctorId, date date)
      bookAppointment(args, cb) {
        try {
          const { patient, doctorId, date } = args;

          if (!patient || !doctorId || !date) {
            return cb({
              Fault: {
                faultcode: "tns:BadRequest",
                faultstring: "Missing patient, doctorId, or date",
                detail: { field: "patient|doctorId|date" },
              },
            });
          }

          const doc = doctors[doctorId];
          if (!doc) {
            return cb({
              Fault: {
                faultcode: "tns:UnknownDoctor",
                faultstring: `Doctor not found: ${doctorId}`,
                detail: { doctorId },
              },
            });
          }

          const dow = ymdToWeekday(date);
          if (!doc.workingDays.includes(dow)) {
            return cb({
              Fault: {
                faultcode: "tns:DoctorNotAvailable",
                faultstring: `${doc.name} does not work on this day`,
                detail: { doctorId, date, dayOfWeek: dow },
              },
            });
          }

          const key = `${doctorId}|${date}`;
          counters[key] = counters[key] || 0;

          if (counters[key] >= doc.limitPerDay) {
            // Custom SOAP Fault when daily limit exceeded
            return cb({
              Fault: {
                faultcode: "tns:AppointmentLimitExceeded",
                faultstring: `Daily limit reached for ${doc.name} on ${date}`,
                detail: {
                  doctorId,
                  date,
                  limit: doc.limitPerDay,
                },
              },
            });
          }

          counters[key]++;

          // Create a very simple confirmation id
          const confirmationId = `${doctorId}-${date}-${counters[key]}`;

          return cb({
            confirmation: {
              id: confirmationId,
              doctorName: doc.name,
              scheduledDate: date,
              patientSummary: `${patient.firstName} ${patient.lastName} (${patient.ageGroup})`,
            },
          });
        } catch (err) {
          console.error(err);
          return cb({
            Fault: {
              faultcode: "tns:ServerError",
              faultstring: "Unexpected server error",
            },
          });
        }
      },

      // getDoctorInfo(string doctorId) -> returns working days and limit
      getDoctorInfo(args, cb) {
        const { doctorId } = args;
        const doc = doctors[doctorId];
        if (!doc) {
          return cb({
            Fault: {
              faultcode: "tns:UnknownDoctor",
              faultstring: `Doctor not found: ${doctorId}`,
              detail: { doctorId },
            },
          });
        }
        cb({
          doctor: {
            id: doctorId,
            name: doc.name,
            workingDays: { day: doc.workingDays },
            limitPerDay: doc.limitPerDay,
          },
        });
      },
    },
  },
};

const wsdlPath = path.join(__dirname, "wsdl", "clinic.wsdl");
const xml = fs.readFileSync(wsdlPath, "utf8");

app.get("/", (req, res) => {
  res.send("Clinic SOAP Service is running. WSDL at /wsdl?wsdl");
});

app.get("/wsdl", (req, res) => {
  res.type("application/xml").send(xml);
});

// Serve basic UI at /ui
app.use("/ui", express.static(path.join(__dirname, "public")));

// Attach SOAP server at /soap
const server = app.listen(PORT, () => {
  const url = `http://localhost:${PORT}/soap`;
  soap.listen(server, "/soap", service, xml);
  console.log(`Express listening on ${PORT}`);
  console.log(`SOAP endpoint: ${url}`);
});

/** --------- WSDL-backed JSON proxy (consumes the WSDL) ---------- */

// Cache soap client created from WSDL
let clientPromise;
async function getSoapClient() {
  if (!clientPromise) {
    clientPromise = soap.createClientAsync(wsdlPath); // uses your WSDL to build a client
  }
  return clientPromise;
}

// Helper to surface SOAP Faults
function extractFault(err) {
  try {
    return err.root?.Envelope?.Body?.Fault ?? err.message;
  } catch {
    return err.message;
  }
}

// GET DOCTOR INFO via WSDL client
app.post("/proxy/getDoctorInfo", async (req, res) => {
  try {
    const client = await getSoapClient();
    const [result] = await client.getDoctorInfoAsync({
      doctorId: req.body.doctorId,
    });
    res.json(result);
  } catch (e) {
    res.status(400).json({ fault: extractFault(e) });
  }
});

// BOOK APPOINTMENT via WSDL client
app.post("/proxy/bookAppointment", async (req, res) => {
  try {
    const client = await getSoapClient();
    // Body should match the WSDL-defined shape
    const [result] = await client.bookAppointmentAsync(req.body);
    res.json(result);
  } catch (e) {
    res.status(400).json({ fault: extractFault(e) });
  }
});
