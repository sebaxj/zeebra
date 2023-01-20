import React, {Component} from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import MapboxGL from '@rnmapbox/maps';
import axios, {AxiosResponse} from 'axios';

MapboxGL.setAccessToken('sk.eyJ1Ijoic2ViYXhqIiwiYSI6ImNsZDFjdHJjNTI0dTUzem9lazI1Y3U5anMifQ.jrVBH5jTZdK_kqTmib6Oxg');

type ExploreProps = {};

export default class Explore extends Component<
  ExploreProps,
  {latitude: number | null; longitude: number | null; featureCollection: any}
> {
  constructor(props: ExploreProps) {
    super(props);
    this.state = {
      latitude: null,
      longitude: null,
      featureCollection: null,
    };
  }

  componentDidMount() {
    MapboxGL.setTelemetryEnabled(false);
  }

  private async getFeatures(): Promise<void> {
    try {
      const response: AxiosResponse = await axios.get(
        'https://nominatim.openstreetmap.org/search?q=empire+state+building&format=geojson',
      );
      this.setState({featureCollection: response.data});
    } catch (error: unknown) {
      console.log(error);
    }
  }

  private renderAnnotations(): JSX.Element {
    return this.state.featureCollection === null ? (
      <View />
    ) : (
      <MapboxGL.ShapeSource id="route" shape={this.state.featureCollection}>
        <MapboxGL.LineLayer
          id="root"
          sourceLayerID="route"
          style={{
            lineColor: 'rgba(0,0,255,0)',
            lineWidth: 5,
            lineCap: 'round',
            lineJoin: 'round',
          }}
        />
      </MapboxGL.ShapeSource>
    );
  }

  render() {
    return (
      <View style={styles.page}>
        <View style={styles.container}>
          <TouchableOpacity
            style={{position: 'absolute', top: 40, right: 40, zIndex: 1}}
            onPress={() => this.getFeatures()}>
            <Text>Get Features</Text>
          </TouchableOpacity>
          <MapboxGL.MapView
            zoomEnabled={true}
            scaleBarEnabled={false}
            styleURL="mapbox://styles/mapbox/light-v11"
            style={styles.map}>
            <MapboxGL.UserLocation
              onUpdate={(location: MapboxGL.Location) => {
                this.setState({latitude: location.coords.latitude, longitude: location.coords.longitude});
              }}
            />
            <MapboxGL.Camera
              zoomLevel={12}
              animationMode="moveTo"
              centerCoordinate={[this.state.longitude || -122.419418, this.state.latitude || 37.774929]}
            />
          </MapboxGL.MapView>
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5FCFF',
  },
  container: {
    height: '100%',
    width: '100%',
    backgroundColor: 'tomato',
  },
  map: {
    flex: 1,
  },
});
