import { useState } from "react";

function useDocuments(initialDocs) {
  const [documents, setDocuments] = useState(initialDocs);

  const handleFileChange = (e) => {
    const { name, multiple } = e.target;
    const newFiles = Array.from(e.target.files);

    setDocuments((prev) => ({
      ...prev,
      [name]: multiple ? [...prev[name], ...newFiles] : newFiles,
    }));

    e.target.value = "";
  };

  const handleRemoveFile = (name, index) => {
    setDocuments((prev) => ({
      ...prev,
      [name]: prev[name].filter((_, i) => i !== index),
    }));
  };

  return { documents, handleFileChange, handleRemoveFile };
}

export default useDocuments;
