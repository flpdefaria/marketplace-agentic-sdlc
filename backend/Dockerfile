FROM mcr.microsoft.com/dotnet/sdk:11.0.100 AS build
WORKDIR /src
COPY global.json Directory.Build.props Directory.Packages.props ./
COPY src/Marketplace.Api/Marketplace.Api.csproj src/Marketplace.Api/
RUN dotnet restore src/Marketplace.Api
COPY src/ src/
RUN dotnet publish src/Marketplace.Api -c Release --no-restore -o /app

FROM mcr.microsoft.com/dotnet/aspnet:11.0
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_HTTP_PORTS=5080
EXPOSE 5080
USER $APP_UID
ENTRYPOINT ["dotnet", "Marketplace.Api.dll"]
