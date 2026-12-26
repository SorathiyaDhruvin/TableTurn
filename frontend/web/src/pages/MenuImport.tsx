
import { useState } from "react";
import axios from "axios";

export default function MenuImport() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();

    if (!file) {
      setError("Please select an Excel file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response = await axios.post(
        "http://localhost:3000/api/v1/imports/menu",
        formData
      );

      setMessage(
        response.data.message ?? "Menu imported successfully."
      );
      setFile(null);
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ?? "Menu import failed."
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold">Import Client Menu</h1>
        <p className="mt-2 text-gray-500">
          Upload the client's Excel menu file.
        </p>

        <form
          onSubmit={handleImport}
          className="mt-6 space-y-5 rounded-xl border bg-white p-6"
        >
          <label className="block text-sm font-medium">
            Select Excel File
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) =>
                setFile(e.target.files?.[0] ?? null)
              }
              className="mt-2 block w-full rounded-lg border p-3"
            />
          </label>

          {file && (
            <p className="text-sm text-gray-600">
              Selected: {file.name}
            </p>
          )}

          {message && (
            <p className="rounded-lg bg-green-50 p-3 text-green-700">
              {message}
            </p>
          )}

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!file || loading}
            className="rounded-lg bg-blue-600 px-5 py-3 text-white disabled:opacity-50"
          >
            {loading ? "Importing..." : "Import Menu"}
          </button>
        </form>
      </div>
    </main>
  );
}
