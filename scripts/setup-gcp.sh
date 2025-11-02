#!/bin/bash
# Google Cloud Platform Setup Script for Trustle

echo "🚀 Setting up Google Cloud Platform services for Trustle..."

# Set your project ID
PROJECT_ID="trustle-475807"
REGION="us-central1"

# Authenticate (if not already)
echo "📋 Checking authentication..."
gcloud auth list

# Set project
echo "🔧 Setting project to $PROJECT_ID..."
gcloud config set project $PROJECT_ID

# Enable required APIs
echo "🔌 Enabling required APIs..."
gcloud services enable aiplatform.googleapis.com
gcloud services enable storage-component.googleapis.com
gcloud services enable cloudfunctions.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable logging.googleapis.com
gcloud services enable monitoring.googleapis.com
gcloud services enable secretmanager.googleapis.com

# Create Cloud Storage bucket for media
echo "📦 Creating Cloud Storage bucket..."
gsutil mb -p $PROJECT_ID -c STANDARD -l $REGION gs://trustle-media-$PROJECT_ID || echo "Bucket may already exist"

# Set bucket permissions
echo "🔒 Setting bucket permissions..."
gsutil iam ch allUsers:objectViewer gs://trustle-media-$PROJECT_ID || echo "Skipping public access"

# Create service account for Vertex AI
echo "👤 Creating service account for Vertex AI..."
gcloud iam service-accounts create trustle-vertex-ai \
    --display-name="Trustle Vertex AI Service Account" \
    --project=$PROJECT_ID || echo "Service account may already exist"

# Grant necessary permissions
echo "🔐 Granting permissions..."
gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:trustle-vertex-ai@$PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/aiplatform.user" || echo "Role may already be assigned"

gcloud projects add-iam-policy-binding $PROJECT_ID \
    --member="serviceAccount:trustle-vertex-ai@$PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/storage.objectAdmin" || echo "Role may already be assigned"

# Create service account key (optional - for local development)
echo "🔑 Creating service account key..."
gcloud iam service-accounts keys create ./gcp-service-account-key.json \
    --iam-account=trustle-vertex-ai@$PROJECT_ID.iam.gserviceaccount.com \
    --project=$PROJECT_ID || echo "Key file may already exist"

echo "✅ GCP setup complete!"
echo ""
echo "Next steps:"
echo "1. Review the created resources in GCP Console"
echo "2. Add environment variables to your .env file"
echo "3. Update your code to use Vertex AI (see GCP_SETUP.md)"

