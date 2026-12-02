# Deploying Fincedo on AWS

Layout: one EC2 server runs nginx (serves the React build and forwards /api to the .NET API). KYC files go to a private S3 bucket. Data lives in RDS PostgreSQL. All three are in the same region (examples use ap-south-1).

## 1. S3 bucket for KYC files

1. S3 > Create bucket. Name it something unique, region ap-south-1.
2. Keep "Block all public access" ON.
3. Default encryption: SSE-S3.

The API stores the object key (kyc/<random>.pdf) in the database. Files are never public; a logged-in user downloads them through the API, which checks ownership first.

## 2. IAM role for the server

1. IAM > Roles > Create role > AWS service > EC2.
2. Create an inline policy:

        {
          "Version": "2012-10-17",
          "Statement": [{
            "Effect": "Allow",
            "Action": ["s3:PutObject", "s3:GetObject"],
            "Resource": "arn:aws:s3:::YOUR_BUCKET_NAME/kyc/*"
          }]
        }

3. Name it fincedo-ec2-role. No access keys are needed anywhere in the code.

## 3. Database (RDS)

1. RDS > Create database > PostgreSQL > Free tier template.
2. Set a master username and password and keep them safe.
3. Public access: No. Initial database name: fincedo.
4. After the EC2 server exists, edit the RDS security group and allow inbound 5432 from the EC2 security group.

## 4. EC2 server

1. Launch Ubuntu 22.04, t3.micro (or the free tier type), attach fincedo-ec2-role under Advanced > IAM instance profile.
2. Security group inbound: SSH (22) from your IP only, HTTP (80) from anywhere.
3. Connect and install:

        sudo apt update
        sudo apt install -y nginx dotnet-runtime-8.0 aspnetcore-runtime-8.0
        sudo mkdir -p /var/www/fincedo/api /var/www/fincedo/web

## 5. Build on your laptop and upload

    cd backend
    dotnet publish -c Release -o publish
    cd ../frontend
    npm install
    npm run build

Copy backend/publish/* to /var/www/fincedo/api and frontend/dist/* to /var/www/fincedo/web (scp or WinSCP).

## 6. Configure and start

1. Copy deploy/fincedo.env.example to /etc/fincedo.env on the server and fill every value. Generate the JWT secret with `openssl rand -base64 48`. Then:

        sudo chmod 600 /etc/fincedo.env

2. Install the service and nginx config:

        sudo cp fincedo.service /etc/systemd/system/
        sudo chown -R www-data:www-data /var/www/fincedo/api
        sudo systemctl daemon-reload
        sudo systemctl enable --now fincedo
        sudo cp nginx.conf /etc/nginx/sites-available/fincedo
        sudo ln -sf /etc/nginx/sites-available/fincedo /etc/nginx/sites-enabled/fincedo
        sudo rm -f /etc/nginx/sites-enabled/default
        sudo nginx -t && sudo systemctl restart nginx

3. Open http://YOUR_EC2_PUBLIC_IP. Check the API logs with `sudo journalctl -u fincedo -f`.

## 7. After deploying

- The site runs on plain HTTP until you attach a domain and a certificate (certbot with nginx). Do this before any real customer data.
- Set an AWS billing alert, and stop the EC2 instance and RDS database when you do not need them.
- The agent login is created from Seed__AgentEmail and Seed__AgentPassword the first time the database is created. Share those credentials with reviewers in your submission message, not in the code.
