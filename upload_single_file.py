import os

token = os.getenv("HF_TOKEN")
if not token:
    raise ValueError("HF_TOKEN environment variable is not set")
repo_id = "mohsin2026/space1"
api = HfApi()

print("Uploading Home.tsx to Hugging Face Space...")
api.upload_file(
    path_or_fileobj="frontend/src/pages/Home.tsx",
    path_in_repo="frontend/src/pages/Home.tsx",
    repo_id=repo_id,
    repo_type="space",
    token=token,
)
print("File upload complete!")