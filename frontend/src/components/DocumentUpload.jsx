import Field from "./Field";
import { MAX_FILE_SIZE_MB } from "../utils/constants";

const formatSize = (bytes) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

function DocumentUpload({ label, name, files, multiple, error, onChange, onRemove }) {
  return (
    <Field label={label} error={error} hint={`PDF, JPG or PNG, up to ${MAX_FILE_SIZE_MB} MB each`}>
      <input type="file" name={name} multiple={multiple}
        accept=".pdf,.jpg,.jpeg,.png" onChange={onChange} className="file-input" />
      {files.length > 0 && (
        <ul className="file-list">
          {files.map((file, index) => (
            <li key={index}>
              <span className="file-name">{file.name}</span>
              <span className="file-size">{formatSize(file.size)}</span>
              <button type="button" className="btn-link danger" onClick={() => onRemove(name, index)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}

export default DocumentUpload;
