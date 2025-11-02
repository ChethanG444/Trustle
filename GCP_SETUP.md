# Google Cloud Platform Setup Guide

This guide will help you leverage your $500 Google Cloud credits to enhance your Trustle application with enterprise-grade cloud services.

## Current Setup
- ✅ Firebase (Firestore, Auth, Hosting)
- ✅ Gemini API (via @google/genai, client-side)
- ✅ React/Vite frontend

## Recommended GCP Services to Add

### 1. **Vertex AI** (Priority: High)
**Why**: 
- Better quotas and rate limits than Gemini API
- Enterprise features (custom models, batch processing)
- Better cost management with your credits
- More reliable for production workloads

**Cost**: ~$0.0001-0.001 per 1K tokens (varies by model)

### 2. **Cloud Storage** (Priority: Medium)
**Why**:
- Store uploaded images/videos securely
- Better than keeping files in Firestore
- CDN integration available

**Cost**: ~$0.020 per GB/month storage, $0.05 per GB transfer

### 3. **Cloud Functions v2** (Priority: High)
**Why**:
- Keep API keys secure (server-side only)
- Better rate limiting and error handling
- Can process heavy workloads
- Automatic scaling

**Cost**: ~$0.40 per million invocations, compute time billed

### 4. **Cloud Monitoring & Logging** (Priority: Medium)
**Why**:
- Track API usage and costs
- Debug issues faster
- Monitor performance

**Cost**: Free tier generous, then pay-as-you-go

### 5. **Cloud Scheduler** (Priority: Low)
**Why**:
- Periodic data refreshes
- Automated report generation
- Cleanup tasks

**Cost**: Free tier: 3 jobs per month, then $0.10 per job

## Setup Steps

### Step 1: Enable GCP Services

```bash
# Install Google Cloud CLI if not already installed
# Download from: https://cloud.google.com/sdk/docs/install

# Authenticate
gcloud auth login

# Set your project
gcloud config set project trustle-475807

# Enable required APIs
gcloud services enable aiplatform.googleapis.com
gcloud services enable storage-component.googleapis.com
gcloud services enable cloudfunctions.googleapis.com
gcloud services enable cloudbuild.googleapis.com
gcloud services enable logging.googleapis.com
gcloud services enable monitoring.googleapis.com
```

### Step 2: Set Up Vertex AI

Vertex AI allows you to use the same Gemini models with better quotas and enterprise features.

**Benefits over Gemini API**:
- Higher rate limits
- Better cost controls
- Project-based authentication
- Usage tracking in GCP Console

### Step 3: Set Up Cloud Storage Bucket

```bash
# Create bucket for media files
gsutil mb -p trustle-475807 -c STANDARD -l us-central1 gs://trustle-media-475807
```

### Step 4: Set Up Cloud Functions

Move sensitive API operations to server-side functions for security.

## Migration Strategy

### Phase 1: Vertex AI Integration (Recommended First)
- Replace `@google/genai` with Vertex AI SDK
- Use service account authentication
- Better error handling and quotas

### Phase 2: Cloud Functions (Optional but Recommended)
- Move API key to server-side
- Process heavy workloads on server
- Better security posture

### Phase 3: Cloud Storage (As Needed)
- Move media uploads to Cloud Storage
- Integrate with your existing Firestore

## Cost Estimation (with $500 credits)

Assuming moderate usage:
- **Vertex AI**: $50-150/month (depends on usage)
- **Cloud Storage**: $5-20/month (depends on storage)
- **Cloud Functions**: $10-50/month (depends on invocations)
- **Firebase**: $0-25/month (usually free tier covers it)
- **Monitoring**: $5-15/month

**Total estimated**: $70-260/month, so your $500 credits will last 2-7 months depending on usage.

## Implementation Options

### Option A: Quick Migration - Vertex AI (Client-Side)
**Pros**: Easy migration, better quotas, no code changes needed
**Cons**: API key still exposed in client

1. Run setup script: `.\scripts\setup-gcp.ps1`
2. Add to `.env`:
   ```
   VITE_USE_VERTEX_AI=true
   VITE_GCP_PROJECT_ID=trustle-475807
   ```
3. The `@google/genai` package supports Vertex AI - just needs different config

### Option B: Recommended - Cloud Functions + Vertex AI
**Pros**: API keys secure, better rate limiting, cost tracking
**Cons**: Requires serverless function setup

1. Run setup script
2. Deploy Cloud Functions
3. Update frontend to call functions instead of direct API

### Option C: Full Stack Migration
**Pros**: Maximum security, scalability, enterprise features
**Cons**: Most complex, requires more setup

Includes all services: Vertex AI + Cloud Functions + Cloud Storage + Monitoring

## Quick Start

### Step 1: Run Setup Script

```powershell
# Windows PowerShell
.\scripts\setup-gcp.ps1

# This will:
# - Enable all required APIs
# - Create Cloud Storage bucket
# - Create service account
# - Set up permissions
```

### Step 2: Add Environment Variables

Add to your `.env` file:
```env
# Google Cloud Configuration
VITE_GCP_PROJECT_ID=trustle-475807
VITE_GCP_REGION=us-central1
VITE_USE_VERTEX_AI=true

# Keep existing Gemini API key as fallback
VITE_GEMINI_API_KEY=your-key-here
```

### Step 3: Choose Your Path

- **Quick**: Just update environment variables, code already supports both
- **Recommended**: Deploy Cloud Functions (see `functions/` folder example)
- **Full**: Implement all services above

## Monitoring Your Credits

1. **Billing Dashboard**: https://console.cloud.google.com/billing
2. **Set Budget Alerts**: Get notified at 50%, 75%, 90% usage
3. **Cost Breakdown**: See which services use most credits

## Cost Optimization Tips

1. **Use Cloud Functions** instead of always-on servers
2. **Enable Cloud CDN** for static assets (reduces egress costs)
3. **Set up auto-scaling** to handle traffic spikes efficiently
4. **Use caching** to reduce API calls
5. **Monitor regularly** to catch unexpected usage

## Next Steps

1. **Run the setup script** to enable services
2. **Review costs** in GCP Console
3. **Choose implementation path** (A, B, or C)
4. **Let me know** which path you prefer, and I'll help implement it!


