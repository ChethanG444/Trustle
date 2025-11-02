# Google Cloud Platform Setup Script for Trustle (PowerShell)

Write-Host "🚀 Setting up Google Cloud Platform services for Trustle..." -ForegroundColor Green

# Set your project ID
$PROJECT_ID = "trustle-475807"
$REGION = "us-central1"

# Authenticate (if not already)
Write-Host "📋 Checking authentication..." -ForegroundColor Yellow
gcloud auth list

# Set project
Write-Host "🔧 Setting project to $PROJECT_ID..." -ForegroundColor Yellow
gcloud config set project $PROJECT_ID

# Enable required APIs
Write-Host "🔌 Enabling required APIs..." -ForegroundColor Yellow
gcloud services enable aiplatform.googleapis.com
gcloud services enable storage-component.googleapis.com
gcloud services enable cloudfunctions.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable logging.googleapis.com
gcloud services enable monitoring.googleapis.com
gcloud services enable secretmanager.googleapis.com

# Create Cloud Storage bucket for media
Write-Host "📦 Creating Cloud Storage bucket..." -ForegroundColor Yellow
$bucketName = "trustle-media-$PROJECT_ID"
try {
    gsutil mb -p $PROJECT_ID -c STANDARD -l $REGION "gs://$bucketName"
    Write-Host "✅ Bucket created successfully" -ForegroundColor Green
} catch {
    Write-Host "⚠️ Bucket may already exist" -ForegroundColor Yellow
}

# Set bucket permissions (make it publicly readable for media)
Write-Host "🔒 Setting bucket permissions..." -ForegroundColor Yellow
try {
    gsutil iam ch allUsers:objectViewer "gs://$bucketName"
} catch {
    Write-Host "⚠️ Skipping public access configuration" -ForegroundColor Yellow
}

# Create service account for Vertex AI
Write-Host "👤 Creating service account for Vertex AI..." -ForegroundColor Yellow
try {
    gcloud iam service-accounts create trustle-vertex-ai `
        --display-name="Trustle Vertex AI Service Account" `
        --project=$PROJECT_ID
    Write-Host "✅ Service account created" -ForegroundColor Green
} catch {
    Write-Host "⚠️ Service account may already exist" -ForegroundColor Yellow
}

# Grant necessary permissions
Write-Host "🔐 Granting permissions..." -ForegroundColor Yellow
$serviceAccount = "trustle-vertex-ai@$PROJECT_ID.iam.gserviceaccount.com"

try {
    gcloud projects add-iam-policy-binding $PROJECT_ID `
        --member="serviceAccount:$serviceAccount" `
        --role="roles/aiplatform.user"
} catch {
    Write-Host "⚠️ Role may already be assigned" -ForegroundColor Yellow
}

try {
    gcloud projects add-iam-policy-binding $PROJECT_ID `
        --member="serviceAccount:$serviceAccount" `
        --role="roles/storage.objectAdmin"
} catch {
    Write-Host "⚠️ Role may already be assigned" -ForegroundColor Yellow
}

# Create service account key (for local development - BE CAREFUL WITH THIS FILE)
Write-Host "🔑 Creating service account key..." -ForegroundColor Yellow
try {
    gcloud iam service-accounts keys create ./gcp-service-account-key.json `
        --iam-account=$serviceAccount `
        --project=$PROJECT_ID
    Write-Host "✅ Service account key created - KEEP THIS FILE SECRET!" -ForegroundColor Green
    Write-Host "⚠️ Add gcp-service-account-key.json to .gitignore!" -ForegroundColor Red
} catch {
    Write-Host "⚠️ Key file may already exist" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "✅ GCP setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Review the created resources in GCP Console: https://console.cloud.google.com" -ForegroundColor White
Write-Host "2. Add environment variables to your .env file" -ForegroundColor White
Write-Host "3. Update your code to use Vertex AI (see GCP_SETUP.md)" -ForegroundColor White
Write-Host ""
Write-Host "💰 Monitor your usage at: https://console.cloud.google.com/billing" -ForegroundColor Cyan

