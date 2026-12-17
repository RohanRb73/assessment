import type { NasaFeedQueryVariables } from '../../../.mesh';

type NasaObject = {
  id: string;
  name: string;
  is_potentially_hazardous_asteroid: boolean;
  estimated_diameter: {
    kilometers: { estimated_diameter_min: number; estimated_diameter_max: number };
  };
  close_approach_data: {
    close_approach_date: string;
    relative_velocity: { kilometers_per_hour: string };
    miss_distance: { kilometers: string };
  }[];
};

function mapObjects(byDate: Record<string, NasaObject[]>) {
  return Object.entries(byDate).flatMap(([date, objects]) =>
    objects.map(object => {
      const diameter = object.estimated_diameter.kilometers;
      const approaches = object.close_approach_data;
      const approach = approaches.find(item => item.close_approach_date === date) ?? approaches[0];

      return {
        id: object.id,
        name: object.name,
        isPotentiallyHazardousAsteroid: object.is_potentially_hazardous_asteroid,
        estimatedDiameterMinKm: diameter.estimated_diameter_min,
        estimatedDiameterMaxKm: diameter.estimated_diameter_max,
        closeApproachDate: approach?.close_approach_date,
        relativeVelocityKph: approach?.relative_velocity.kilometers_per_hour,
        missDistanceKm: approach?.miss_distance.kilometers,
      };
    })
  );
}

export async function nearEarthObjects(_: unknown, args: NasaFeedQueryVariables) {
  const { getMeshSDK } = await import('../../../.mesh');
  const { neoFeed } = await getMeshSDK().NasaFeed(args);
  if (!neoFeed) return null;

  return {
    elementCount: neoFeed.element_count,
    objects: mapObjects(neoFeed.near_earth_objects ?? {}),
  };
}
