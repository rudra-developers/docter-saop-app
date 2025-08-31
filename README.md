<h1 align="center">Rule-Based Doctor Appointment App</h1>

A simple **SOAP service** built with **Node.js + Express** for clinic appointment booking.

## ✨ Features
- Doctors have fixed **working days** and **daily patient limits**.
- Exceeding limits or invalid bookings → **custom SOAP Fault**.
- **WSDL** defines the contract with a complex `Patient` type.
- Includes a minimal **web UI** and a **WSDL-backed JSON proxy**.

## 🚀 Run
```bash
npm install
npm start
````

* UI:   [http://localhost:3000/ui](http://localhost:3000/ui)
* WSDL: [http://localhost:3000/wsdl?wsdl](http://localhost:3000/wsdl?wsdl)
* SOAP: [http://localhost:3000/soap](http://localhost:3000/soap)

## 🔌 Endpoints

* `POST /soap` → SOAP XML
* `POST /proxy/getDoctorInfo` → JSON (via WSDL client)
* `POST /proxy/bookAppointment` → JSON (via WSDL client)

## 🧪 Example

Book an appointment (SOAP):

```xml
<Envelope xmlns="http://schemas.xmlsoap.org/soap/envelope/">
  <Body>
    <bookAppointmentRequest xmlns="http://example.com/clinic">
      <patient>
        <firstName>Asha</firstName>
        <lastName>Patel</lastName>
        <ageGroup>ADULT</ageGroup>
        <preferredLanguage>EN</preferredLanguage>
        <address>
          <line1>221B Baker St</line1>
          <city>Mumbai</city>
          <state>MH</state>
          <pincode>400001</pincode>
        </address>
      </patient>
      <doctorId>D1</doctorId>
      <date>2025-09-01</date>
    </bookAppointmentRequest>
  </Body>
</Envelope>
```
