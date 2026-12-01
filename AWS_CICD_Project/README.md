# AWS CI/CD Project: GitHub, CodePipeline, CodeBuild, and S3

This project is a small static website with a beginner-friendly AWS deployment workflow. AWS CodePipeline watches a GitHub branch, AWS CodeBuild validates and packages the site using `buildspec.yml`, and a CodePipeline S3 deploy action publishes the artifact to an S3 bucket configured for static website hosting.

## Project structure

```text
AWS_CICD_Project/
├── index.html
├── style.css
├── script.js
├── buildspec.yml
├── README.md
└── .gitignore
```

## What you will learn

- **Git** tracks changes and lets you save project history as commits.
- **GitHub** hosts your Git repository and provides the source for the pipeline.
- **Continuous Integration (CI)** checks and packages every selected source revision with CodeBuild.
- **Continuous Delivery (CD)** moves a successful build artifact to the deployment stage.
- **AWS CodePipeline** connects the source, build, and deploy stages.
- **AWS CodeBuild** reads `buildspec.yml`, checks the site files and JavaScript syntax, and produces an artifact.
- **Amazon S3** stores and serves the static website files.
- **AWS IAM** grants the pipeline only the permissions it needs.

## 1. Preview the website

Open `index.html` in a browser, or open this folder in VS Code and use **File → Open Folder**. The project has no local package dependencies. The tip button is a small JavaScript interaction.

## 2. Create a GitHub repository and push the source

Create a new, empty GitHub repository named `AWS_CICD_Project`. Do not initialize it with another README, `.gitignore`, or license.

Open a terminal in this project folder. Replace the example URL with your repository URL:

```bash
git init
git branch -M main
git add .
git status
git commit -m "Create AWS CI/CD starter website"
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/AWS_CICD_Project.git
git push -u origin main
```

If Git has not been configured on this computer:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

Useful commands:

| Command | Purpose |
| --- | --- |
| `git status` | See changed and staged files |
| `git add .` | Stage non-ignored changes |
| `git commit -m "Describe the change"` | Save a snapshot to local history |
| `git log --oneline` | Review recent commits |
| `git push` | Upload commits to GitHub |
| `git pull` | Download and integrate remote changes |

## 3. Create and configure the S3 website bucket

In the AWS Console:

1. Create an S3 bucket with a globally unique name, and choose a Region.
2. Keep the bucket name and Region handy for the deploy stage.
3. If this is a public learning website, open the bucket's **Permissions** tab and edit **Block public access** to allow the bucket policy below. Review the warning; account- or organization-level controls can still block public access.
4. Add a bucket policy after replacing `YOUR_BUCKET_NAME`:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Sid": "AllowPublicWebsiteRead",
         "Effect": "Allow",
         "Principal": "*",
         "Action": "s3:GetObject",
         "Resource": "arn:aws:s3:::YOUR_BUCKET_NAME/*"
       }
     ]
   }
   ```

5. In **Properties → Static website hosting**, enable website hosting and set the index document to `index.html`.
6. Copy the **Bucket website endpoint** shown in the bucket properties. This will be the public URL after a successful deployment.

> **Public access warning:** The bucket policy makes website objects readable by anyone. Upload only files intended to be public. Never put credentials or private data in this project. S3 website endpoints use HTTP; for production HTTPS, consider CloudFront with a private S3 origin.

## 4. Create the CodeBuild project

In AWS CodeBuild, create a build project with these settings:

- **Source provider:** AWS CodePipeline
- **Environment image:** Managed image, Linux, Standard, `aws/codebuild/standard:7.0`
- **Environment type:** Linux
- **Buildspec:** Use a buildspec file; path `buildspec.yml`
- **Artifacts:** CodePipeline

The buildspec checks that `index.html`, `style.css`, and `script.js` exist, runs `node --check script.js`, copies the website files into `dist/`, and exports `dist/` as the build artifact. It does not need AWS access to the website bucket.

Use the CodeBuild service role created for this project. It needs CloudWatch Logs permissions and access to read/write the CodePipeline artifact store. Do not give the build role access to deploy website files when the CodePipeline deploy action can do that instead.

## 5. Create a CodePipeline pipeline

Create a pipeline with these stages:

### Source

- **Provider:** GitHub (via GitHub App / CodeConnections)
- Connect your GitHub account when prompted and select the `AWS_CICD_Project` repository.
- **Branch:** `main`
- Enable change detection so a push to this branch starts the pipeline.

### Build

- **Provider:** AWS CodeBuild
- Select the CodeBuild project created in the previous step.
- Use its output artifact as the input to the deploy stage. The buildspec's `artifacts` section packages the contents of `dist/`.

### Deploy

- **Provider:** Amazon S3
- **Input artifact:** The CodeBuild output artifact
- **Bucket:** Your website bucket
- Enable **Extract file before deploy** so `index.html`, `style.css`, and `script.js` are at the bucket root.

Use a separate S3 bucket for the CodePipeline artifact store; do not use the public website bucket for pipeline artifacts.

## 6. Apply least-privilege deploy permissions

The CodePipeline service role needs permission to upload the deployment artifact to the website bucket. Scope the permission to this bucket. Replace `YOUR_BUCKET_NAME`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DeployWebsiteFiles",
      "Effect": "Allow",
      "Action": "s3:PutObject",
      "Resource": "arn:aws:s3:::YOUR_BUCKET_NAME/*"
    }
  ]
}
```

The role also needs its normal permissions for the CodePipeline artifact store and the GitHub connection. Do not attach this website deploy policy to the CodeBuild role; the S3 deploy action runs using the CodePipeline role. Avoid broad `s3:*` permissions.

## 7. Run and verify the pipeline

1. Open the CodePipeline in the AWS Console.
2. Choose **Release change** to run it once, or push a commit to `main`.
3. Confirm the Source, Build, and Deploy stages succeed.
4. Open the S3 website endpoint from the bucket's **Properties → Static website hosting** section.

Try a small update:

```bash
git add index.html
git commit -m "Update the homepage"
git push
```

The push triggers CodePipeline. CodeBuild validates and packages the source; if it passes, the S3 deploy action publishes the build artifact. A failed build prevents the deploy stage from running. Inspect the failed stage's logs in CodePipeline or CloudWatch Logs.

## Troubleshooting

- **No pipeline run after a push:** Check the GitHub connection is available, the pipeline is listening to the correct repository and branch, and change detection is enabled.
- **CodeBuild fails to find files:** Confirm `buildspec.yml` is at the repository root and the build project's source is CodePipeline.
- **JavaScript check fails:** Correct the syntax error reported by `node --check script.js`, then commit and push again.
- **S3 deploy gets Access Denied:** Check the CodePipeline service role, the destination bucket name, and the scoped `s3:PutObject` permission.
- **Website returns 403:** Confirm static website hosting is enabled, `index.html` is the index document, the bucket policy allows public `s3:GetObject`, and public-access blocks do not override it.
- **Website shows an older version:** Confirm the Deploy stage succeeded and that **Extract file before deploy** is enabled.

## Clean up

To avoid future AWS charges, delete the website bucket contents and bucket, CodePipeline pipeline, CodeBuild project, and any artifact bucket you created. Remove the IAM roles and GitHub connection only if no other projects use them.
