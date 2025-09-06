import { useState, useEffect } from "react";
import Recorder from "./Recorder";

function App() {
  const [formData, setFormData] = useState({
    nama: "",
    umur: "",
    consent: false,
  });
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const savedData = localStorage.getItem("formData");
    if (savedData) {
      const parsed = JSON.parse(savedData);
      if (parsed.consent) {
        setFormData(parsed);
        setStarted(true);
      }
    }
  }, []);

  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.consent) {
      window.location.href = "https://it.ngonsul.com";
      return;
    }
    localStorage.setItem("formData", JSON.stringify(formData));
    setStarted(true);
  };

  if (started) {
    return <Recorder nama={formData.nama} umur={formData.umur} />;
  }

  return (
    <div className="form-container">
      <form onSubmit={handleSubmit} className="form">
        <h1>Form Persetujuan</h1>
        <input
          type="text"
          name="nama"
          placeholder="Nama"
          value={formData.nama}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          required
        />
        <input
          type="number"
          name="umur"
          placeholder="Umur"
          value={formData.umur}
          onChange={handleChange}
          className="w-full p-2 border rounded"
          required
        />
        <label className="persetujuan-container flex items-center space-x-2 text-sm">
          <input
            type="checkbox"
            name="consent"
            checked={formData.consent}
            onChange={handleChange}
          />
          <span>Saya setuju untuk melakukan rekaman wajah</span>
        </label>
        <button type="submit">Lanjutkan</button>
      </form>
    </div>
  );
}

export default App;
