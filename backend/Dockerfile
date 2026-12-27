FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

COPY CircuitBay.sln .
COPY src/CircuitBay.Domain/CircuitBay.Domain.csproj src/CircuitBay.Domain/
COPY src/CircuitBay.Application/CircuitBay.Application.csproj src/CircuitBay.Application/
COPY src/CircuitBay.Infrastructure/CircuitBay.Infrastructure.csproj src/CircuitBay.Infrastructure/
COPY src/CircuitBay.Api/CircuitBay.Api.csproj src/CircuitBay.Api/
COPY tests/CircuitBay.Tests/CircuitBay.Tests.csproj tests/CircuitBay.Tests/
RUN dotnet restore

COPY . .
RUN dotnet publish src/CircuitBay.Api/CircuitBay.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:9.0
WORKDIR /app
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
COPY --from=build /app/publish .
EXPOSE 8080
ENTRYPOINT ["dotnet", "CircuitBay.Api.dll"]
