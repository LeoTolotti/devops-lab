#!/bin/bash
set -euo pipefail

awslocal s3 mb s3://devops-bucket || echo "Bucket devops-bucket already exists"
echo "LocalStack resources ready"
