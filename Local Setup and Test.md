# Install and run

```sh
npm ci
npm run dev
```

Run tests in another terminal with `npm test`.

## Scenarios

Open [GraphiQL](http://localhost:4000/graphql). Set **Headers** to `{"client":"web"}`.

```graphql
query GetAddress {
  address(username: "jack") { street city zipcode state }
}

mutation CreateAddress {
  createAddress(
    username: "setup_demo_01"
    address: { street: "100 Main Street", city: "Dallas", zipcode: "75001", state: "TX" }
  ) { street city zipcode state }
}

query NASA {
  nearEarthObjects(startDate: "2015-09-07", endDate: "2015-09-08") {
    elementCount
    objects {
      id name isPotentiallyHazardousAsteroid
      estimatedDiameterMinKm estimatedDiameterMaxKm
      closeApproachDate relativeVelocityKph missDistanceKm
    }
  }
}
```

Select one operation at a time.

| Scenario | Expected |
| --- | --- |
| Headers `{}` or `{"client":""}` | Request rejected |
| `{"client":"strata"}` or `{"client":"STRATA"}` | Queries allowed, mutation blocked |
| `{"client":"web"}` or `{"client":"mobile"}` | Queries and mutation allowed |
| GetAddress with `jack` / unknown user | Address with state / not found |
| CreateAddress | Saves to `data/addresses.json` |
| Repeat with a different city | Duplicate rejected, original unchanged |
| GetAddress with `setup_demo_01` after restart | Dallas, TX |
| Omit input `state`, `username`, or NASA `endDate` | Validation error |
| Repeat GetAddress | New `metadata.requestId` each time. Logs match ID and client. |
| NASA | Count and one flat list across both dates |
| Request `links` inside NASA `objects` | Unknown field error |
