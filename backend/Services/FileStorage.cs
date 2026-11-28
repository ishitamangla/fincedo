using Amazon;
using Amazon.S3;
using Amazon.S3.Model;

namespace Fincedo.Api.Services;

public interface IFileStorage
{
    Task<string> SaveAsync(IFormFile file, CancellationToken ct = default);
    Task<Stream?> OpenAsync(string storedName, CancellationToken ct = default);
}

public class LocalFileStorage : IFileStorage
{
    private readonly string _root;

    public LocalFileStorage(IConfiguration cfg, IWebHostEnvironment env)
    {
        _root = Path.Combine(env.ContentRootPath, cfg["Storage:LocalPath"] ?? "uploads");
        Directory.CreateDirectory(_root);
    }

    public async Task<string> SaveAsync(IFormFile file, CancellationToken ct = default)
    {
        var stored = Guid.NewGuid().ToString("N") + Path.GetExtension(file.FileName).ToLowerInvariant();
        await using var fs = File.Create(Path.Combine(_root, stored));
        await file.CopyToAsync(fs, ct);
        return stored;
    }

    public Task<Stream?> OpenAsync(string storedName, CancellationToken ct = default)
    {
        var path = Path.Combine(_root, Path.GetFileName(storedName));
        Stream? s = File.Exists(path) ? File.OpenRead(path) : null;
        return Task.FromResult(s);
    }
}

public class S3FileStorage : IFileStorage
{
    private readonly IAmazonS3 _s3;
    private readonly string _bucket;

    public S3FileStorage(IConfiguration cfg)
    {
        _bucket = cfg["Storage:Bucket"]!;
        _s3 = new AmazonS3Client(RegionEndpoint.GetBySystemName(cfg["Storage:Region"] ?? "ap-south-1"));
    }

    public async Task<string> SaveAsync(IFormFile file, CancellationToken ct = default)
    {
        var key = "kyc/" + Guid.NewGuid().ToString("N") + Path.GetExtension(file.FileName).ToLowerInvariant();
        await using var stream = file.OpenReadStream();
        await _s3.PutObjectAsync(new PutObjectRequest
        {
            BucketName = _bucket,
            Key = key,
            InputStream = stream,
            ContentType = file.ContentType,
            ServerSideEncryptionMethod = ServerSideEncryptionMethod.AES256
        }, ct);
        return key;
    }

    public async Task<Stream?> OpenAsync(string storedName, CancellationToken ct = default)
    {
        try
        {
            var res = await _s3.GetObjectAsync(_bucket, storedName, ct);
            return res.ResponseStream;
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            return null;
        }
    }
}
