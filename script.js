const form = document.getElementById("resize-form");
const imageInput = document.getElementById("image-input");
const widthInput = document.getElementById("width-mm");
const heightInput = document.getElementById("height-mm");
const dpiInput = document.getElementById("dpi");
const statusNode = document.getElementById("status");
const errorNode = document.getElementById("error");
const previewWrapper = document.getElementById("preview-wrapper");
const previewImage = document.getElementById("preview-image");
const downloadLink = document.getElementById("download-link");

/**
 * Converts millimeters to inches
 * @param {number} mm - Value in millimeters
 * @returns {number} Value in inches
 */
function mmToInch(mm) {
  return mm * 0.03937008;
}

/**
 * Calculates the size in pixels based on dimensions and DPI
 * @param {number} widthMm - Width in millimeters
 * @param {number} heightMm - Height in millimeters
 * @param {number} dpi - Resolution in DPI
 * @returns {number[]} [width, height] in pixels
 */
function getSizeOfField(widthMm, heightMm, dpi) {
  const widthRounded = Math.round(mmToInch(widthMm) * dpi * 10) / 10;
  const heightRounded = Math.round(mmToInch(heightMm) * dpi * 10) / 10;

  return [Math.trunc(widthRounded), Math.trunc(heightRounded)];
}

/**
 * Builds output filename with _resized suffix
 * @param {string} inputName - Original filename
 * @returns {string} Output filename
 */
function buildOutputName(inputName) {
  const dot = inputName.lastIndexOf(".");
  if (dot <= 0) {
    return `${inputName}_resized.png`;
  }
  return `${inputName.slice(0, dot)}_resized.png`;
}

/**
 * Loads an image from a file and returns an Image object
 * @param {File} file - The image file
 * @returns {Promise<Image>} Promise resolving to the loaded image
 */
function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Impossible de lire ce fichier image. Vérifiez que le fichier est une image valide."));
    };

    image.src = objectUrl;
  });
}

/**
 * Clears all status and error messages
 */
function clearMessages() {
  statusNode.textContent = "";
  errorNode.textContent = "";
}

/**
 * Displays an error message
 * @param {string} message - Error message to display
 */
function showError(message) {
  errorNode.textContent = message;
}

/**
 * Displays a success message
 * @param {string} message - Success message to display
 */
function showStatus(message) {
  statusNode.textContent = message;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearMessages();
  downloadLink.hidden = true;
  previewWrapper.hidden = true;

  const file = imageInput.files && imageInput.files[0];
  if (!file) {
    showError("Veuillez sélectionner une image.");
    return;
  }

  const widthMm = Number.parseInt(widthInput.value, 10);
  const heightMm = Number.parseInt(heightInput.value, 10);
  const dpi = Number.parseInt(dpiInput.value, 10);

  if (!Number.isInteger(widthMm) || !Number.isInteger(heightMm) || !Number.isInteger(dpi)) {
    showError("Les valeurs largeur, hauteur et DPI doivent être des nombres entiers.");
    return;
  }

  if (widthMm <= 0 || heightMm <= 0 || dpi <= 0) {
    showError("Les valeurs largeur, hauteur et DPI doivent être supérieures à 0.");
    return;
  }

  try {
    const [fieldWidth, fieldHeight] = getSizeOfField(widthMm, heightMm, dpi);
    const image = await loadImageFromFile(file);

    const canvas = document.createElement("canvas");
    canvas.width = fieldWidth;
    canvas.height = fieldHeight;

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Impossible d'accéder au contexte canvas.");
    }

    const paddingX = Math.floor((fieldWidth - image.width) / 2);
    const paddingY = Math.floor((fieldHeight - image.height) / 2);

    context.clearRect(0, 0, fieldWidth, fieldHeight);
    context.drawImage(image, paddingX, paddingY);

    const outputDataUrl = canvas.toDataURL("image/png");
    previewImage.src = outputDataUrl;
    previewWrapper.hidden = false;

    downloadLink.href = outputDataUrl;
    downloadLink.download = buildOutputName(file.name);
    downloadLink.hidden = false;

    showStatus(
      `✓ Champ généré avec succès : ${fieldWidth} × ${fieldHeight} px. ` +
      `Image positionnée à (${paddingX}, ${paddingY}). ` +
      `Taille image : ${image.width} × ${image.height} px.`
    );
  } catch (error) {
    showError(error instanceof Error ? error.message : "Une erreur inconnue s'est produite.");
  }
});
