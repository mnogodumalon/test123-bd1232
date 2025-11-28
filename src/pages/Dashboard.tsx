import { useEffect, useState } from 'react';
import { format, subDays, startOfWeek, endOfWeek, isWithinInterval, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';
import {
  Dumbbell,
  Utensils,
  TrendingUp,
  Target,
  Activity,
  Flame,
  Scale,
  Clock,
  PlusCircle,
  AlertCircle,
} from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

import type { Workout, Ernaehrung, Ziel, Koerperdaten, WorkoutLog, Uebung } from '@/types/fitness';
import {
  WorkoutsService,
  ErnaehrungService,
  ZieleService,
  KoerperdatenService,
  WorkoutLogsService,
  UebungenService,
  extractRecordId,
} from '@/services/fitnessService';
import {
  TRAININGSTYP_LABELS,
  STIMMUNG_LABELS,
  MAHLZEIT_TYP_LABELS,
} from '@/types/fitness';

import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

// Chart Colors
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658', '#FF6B6B'];

export default function Dashboard() {
  // State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Data
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [ernaehrung, setErnaehrung] = useState<Ernaehrung[]>([]);
  const [ziele, setZiele] = useState<Ziel[]>([]);
  const [koerperdaten, setKoerperdaten] = useState<Koerperdaten[]>([]);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>([]);
  const [uebungen, setUebungen] = useState<Uebung[]>([]);

  // Quick Action Dialogs
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const [quickActionType, setQuickActionType] = useState<'workout' | 'meal'>('workout');
  const [submitting, setSubmitting] = useState(false);

  // Load all data
  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const [workoutsData, ernaehrungData, zieleData, koerperdatenData, logsData, uebungenData] =
        await Promise.all([
          WorkoutsService.getAll(),
          ErnaehrungService.getAll(),
          ZieleService.getAll(),
          KoerperdatenService.getAll(),
          WorkoutLogsService.getAll(),
          UebungenService.getAll(),
        ]);

      setWorkouts(workoutsData);
      setErnaehrung(ernaehrungData);
      setZiele(zieleData);
      setKoerperdaten(koerperdatenData);
      setWorkoutLogs(logsData);
      setUebungen(uebungenData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler beim Laden der Daten');
    } finally {
      setLoading(false);
    }
  }

  // ============================================================
  // KPI CALCULATIONS
  // ============================================================

  const today = new Date();
  const last7Days = subDays(today, 7);
  const last30Days = subDays(today, 30);
  const thisWeekStart = startOfWeek(today, { locale: de });
  const thisWeekEnd = endOfWeek(today, { locale: de });

  // Aktive Ziele
  const activeZiel = ziele.find((z) => z.fields.status === 'aktiv');

  // Workouts diese Woche
  const workoutsThisWeek = workouts.filter((w) => {
    const workoutDate = parseISO(w.fields.datum);
    return isWithinInterval(workoutDate, { start: thisWeekStart, end: thisWeekEnd }) && !w.fields.rest_day;
  });

  // Workouts letzte 7 Tage
  const workoutsLast7Days = workouts.filter((w) => {
    const workoutDate = parseISO(w.fields.datum);
    return workoutDate >= last7Days && !w.fields.rest_day;
  });

  // Durchschnittliche Trainingsdauer letzte 7 Tage (aktuell nicht verwendet, aber bereit für weitere Features)
  // const avgDuration =
  //   workoutsLast7Days.length > 0
  //     ? Math.round(
  //         workoutsLast7Days.reduce((sum, w) => sum + w.fields.dauer_minuten, 0) / workoutsLast7Days.length
  //       )
  //     : 0;

  // Kalorien heute
  const todayString = format(today, 'yyyy-MM-dd');
  const mealsToday = ernaehrung.filter((e) => e.fields.datum === todayString);
  const kaloriesToday = mealsToday.reduce((sum, m) => sum + m.fields.kalorien, 0);
  const proteinToday = mealsToday.reduce((sum, m) => sum + m.fields.protein, 0);

  // Durchschnittliche Kalorien letzte 7 Tage
  const mealsLast7Days = ernaehrung.filter((e) => parseISO(e.fields.datum) >= last7Days);
  const avgKalorien =
    mealsLast7Days.length > 0
      ? Math.round(
          mealsLast7Days.reduce((sum, m) => sum + m.fields.kalorien, 0) /
            new Set(mealsLast7Days.map((m) => m.fields.datum)).size
        )
      : 0;

  // Aktuelles Gewicht
  const sortedKoerperdaten = [...koerperdaten].sort(
    (a, b) => parseISO(b.fields.datum).getTime() - parseISO(a.fields.datum).getTime()
  );
  const currentWeight = sortedKoerperdaten.length > 0 ? sortedKoerperdaten[0].fields.gewicht_kg : null;
  const previousWeight = sortedKoerperdaten.length > 1 ? sortedKoerperdaten[1].fields.gewicht_kg : null;
  const weightChange =
    currentWeight && previousWeight ? Math.round((currentWeight - previousWeight) * 10) / 10 : null;

  // Progress gegen Ziele
  const trainingsZielProgress = activeZiel
    ? Math.round((workoutsThisWeek.length / activeZiel.fields.trainingstage_pro_woche) * 100)
    : 0;
  const kalorienZielProgress = activeZiel
    ? Math.round((kaloriesToday / activeZiel.fields.taeglich_kalorien) * 100)
    : 0;
  const proteinZielProgress = activeZiel
    ? Math.round((proteinToday / activeZiel.fields.taeglich_protein) * 100)
    : 0;

  // ============================================================
  // CHART DATA
  // ============================================================

  // Gewichtsverlauf (letzte 30 Tage)
  const gewichtsData = koerperdaten
    .filter((k) => parseISO(k.fields.datum) >= last30Days)
    .sort((a, b) => parseISO(a.fields.datum).getTime() - parseISO(b.fields.datum).getTime())
    .map((k) => ({
      datum: format(parseISO(k.fields.datum), 'dd.MM', { locale: de }),
      gewicht: k.fields.gewicht_kg,
      kfa: k.fields.kfa_geschaetzt || null,
    }));

  // Trainingstypen (letzte 30 Tage)
  const workoutsLast30Days = workouts.filter(
    (w) => parseISO(w.fields.datum) >= last30Days && !w.fields.rest_day
  );
  const trainingstypenCount: Record<string, number> = {};
  workoutsLast30Days.forEach((w) => {
    const label = TRAININGSTYP_LABELS[w.fields.typ];
    trainingstypenCount[label] = (trainingstypenCount[label] || 0) + 1;
  });
  const trainingstypenData = Object.entries(trainingstypenCount).map(([name, value]) => ({ name, value }));

  // Top 5 Übungen (nach Gesamtvolumen: Gewicht × Wiederholungen)
  const volumeByUebung: Record<string, { name: string; volume: number }> = {};
  workoutLogs.forEach((log) => {
    const uebungId = extractRecordId(log.fields.uebung);
    if (!uebungId) return; // Skip records with missing references

    const uebung = uebungen.find((u) => u.record_id === uebungId);
    if (!uebung) return;

    const volume = log.fields.gewicht * log.fields.wiederholungen;
    if (!volumeByUebung[uebungId]) {
      volumeByUebung[uebungId] = { name: uebung.fields.name, volume: 0 };
    }
    volumeByUebung[uebungId].volume += volume;
  });
  const topUebungenData = Object.values(volumeByUebung)
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 5)
    .map((item) => ({ name: item.name, volume: Math.round(item.volume) }));

  // Makronährstoffe heute
  const makrosData = [
    { name: 'Protein', value: Math.round(proteinToday) },
    { name: 'Kohlenhydrate', value: Math.round(mealsToday.reduce((sum, m) => sum + m.fields.carbs, 0)) },
    { name: 'Fett', value: Math.round(mealsToday.reduce((sum, m) => sum + m.fields.fett, 0)) },
  ].filter((item) => item.value > 0);

  // ============================================================
  // QUICK ACTIONS
  // ============================================================

  async function handleQuickWorkout(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const datum = formData.get('datum') as string; // YYYY-MM-DD
    const typ = formData.get('typ') as Workout['fields']['typ'];
    const dauer = parseInt(formData.get('dauer') as string);
    const stimmung = formData.get('stimmung') as Workout['fields']['stimmung'];

    try {
      await WorkoutsService.create({
        datum, // date/date format: YYYY-MM-DD
        typ,
        dauer_minuten: dauer,
        stimmung,
        rest_day: false,
      });

      await loadData();
      setQuickActionOpen(false);
      e.currentTarget.reset();
    } catch (err) {
      alert('Fehler beim Erstellen des Workouts: ' + (err instanceof Error ? err.message : 'Unbekannter Fehler'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickMeal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const datum = formData.get('datum') as string; // YYYY-MM-DD
    const mahlzeit_typ = formData.get('mahlzeit_typ') as Ernaehrung['fields']['mahlzeit_typ'];
    const beschreibung = formData.get('beschreibung') as string;
    const kalorien = parseInt(formData.get('kalorien') as string);
    const protein = parseInt(formData.get('protein') as string);
    const carbs = parseInt(formData.get('carbs') as string);
    const fett = parseInt(formData.get('fett') as string);

    try {
      await ErnaehrungService.create({
        datum, // date/date format: YYYY-MM-DD
        mahlzeit_typ,
        beschreibung,
        kalorien,
        protein,
        carbs,
        fett,
      });

      await loadData();
      setQuickActionOpen(false);
      e.currentTarget.reset();
    } catch (err) {
      alert('Fehler beim Erstellen der Mahlzeit: ' + (err instanceof Error ? err.message : 'Unbekannter Fehler'));
    } finally {
      setSubmitting(false);
    }
  }

  // ============================================================
  // RENDER
  // ============================================================

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Activity className="w-12 h-12 mx-auto mb-4 animate-spin text-primary" />
          <p className="text-muted-foreground">Lade Dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Fehler</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button onClick={loadData} className="mt-4">
          Erneut versuchen
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Fitness & Ernährungs-Tracker</h1>
          <p className="text-muted-foreground">
            {format(today, 'EEEE, dd. MMMM yyyy', { locale: de })}
          </p>
        </div>

        <Dialog open={quickActionOpen} onOpenChange={setQuickActionOpen}>
          <DialogTrigger asChild>
            <Button size="lg" className="gap-2">
              <PlusCircle className="w-5 h-5" />
              Quick-Action
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Quick-Action hinzufügen</DialogTitle>
              <DialogDescription>Füge schnell ein Workout oder eine Mahlzeit hinzu.</DialogDescription>
            </DialogHeader>

            <div className="flex gap-2 mb-4">
              <Button
                variant={quickActionType === 'workout' ? 'default' : 'outline'}
                onClick={() => setQuickActionType('workout')}
                className="flex-1"
              >
                <Dumbbell className="w-4 h-4 mr-2" />
                Workout
              </Button>
              <Button
                variant={quickActionType === 'meal' ? 'default' : 'outline'}
                onClick={() => setQuickActionType('meal')}
                className="flex-1"
              >
                <Utensils className="w-4 h-4 mr-2" />
                Mahlzeit
              </Button>
            </div>

            {quickActionType === 'workout' ? (
              <form onSubmit={handleQuickWorkout} className="space-y-4">
                <div>
                  <Label htmlFor="datum">Datum</Label>
                  <Input
                    id="datum"
                    name="datum"
                    type="date"
                    defaultValue={todayString}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="typ">Trainingstyp</Label>
                  <Select name="typ" required>
                    <SelectTrigger>
                      <SelectValue placeholder="Wähle Trainingstyp" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(TRAININGSTYP_LABELS).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="dauer">Dauer (Minuten)</Label>
                  <Input
                    id="dauer"
                    name="dauer"
                    type="number"
                    min="1"
                    defaultValue="60"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="stimmung">Stimmung</Label>
                  <Select name="stimmung" defaultValue="gut">
                    <SelectTrigger>
                      <SelectValue placeholder="Wie war's?" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(STIMMUNG_LABELS).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? 'Wird gespeichert...' : 'Workout speichern'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleQuickMeal} className="space-y-4">
                <div>
                  <Label htmlFor="meal-datum">Datum</Label>
                  <Input
                    id="meal-datum"
                    name="datum"
                    type="date"
                    defaultValue={todayString}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="mahlzeit_typ">Mahlzeitentyp</Label>
                  <Select name="mahlzeit_typ" required>
                    <SelectTrigger>
                      <SelectValue placeholder="Wähle Mahlzeitentyp" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(MAHLZEIT_TYP_LABELS).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="beschreibung">Beschreibung</Label>
                  <Textarea
                    id="beschreibung"
                    name="beschreibung"
                    placeholder="Was hast du gegessen?"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="kalorien">Kalorien (kcal)</Label>
                    <Input id="kalorien" name="kalorien" type="number" min="0" required />
                  </div>
                  <div>
                    <Label htmlFor="protein">Protein (g)</Label>
                    <Input id="protein" name="protein" type="number" min="0" required />
                  </div>
                  <div>
                    <Label htmlFor="carbs">Kohlenhydrate (g)</Label>
                    <Input id="carbs" name="carbs" type="number" min="0" required />
                  </div>
                  <div>
                    <Label htmlFor="fett">Fett (g)</Label>
                    <Input id="fett" name="fett" type="number" min="0" required />
                  </div>
                </div>

                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? 'Wird gespeichert...' : 'Mahlzeit speichern'}
                </Button>
              </form>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Aktive Ziele Alert */}
      {!activeZiel && (
        <Alert>
          <Target className="h-4 w-4" />
          <AlertTitle>Keine aktiven Ziele</AlertTitle>
          <AlertDescription>
            Setze dir Ziele, um deine Fortschritte besser zu verfolgen!
          </AlertDescription>
        </Alert>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Workouts diese Woche */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Workouts diese Woche</CardTitle>
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {workoutsThisWeek.length}
              {activeZiel && (
                <span className="text-sm font-normal text-muted-foreground">
                  {' '}
                  / {activeZiel.fields.trainingstage_pro_woche}
                </span>
              )}
            </div>
            {activeZiel && (
              <Progress value={trainingsZielProgress} className="mt-2" />
            )}
            <p className="text-xs text-muted-foreground mt-2">
              {workoutsLast7Days.length} in den letzten 7 Tagen
            </p>
          </CardContent>
        </Card>

        {/* Kalorien heute */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kalorien heute</CardTitle>
            <Flame className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {kaloriesToday.toLocaleString()}
              {activeZiel && (
                <span className="text-sm font-normal text-muted-foreground">
                  {' '}
                  / {activeZiel.fields.taeglich_kalorien.toLocaleString()}
                </span>
              )}
            </div>
            {activeZiel && (
              <Progress value={kalorienZielProgress} className="mt-2" />
            )}
            <p className="text-xs text-muted-foreground mt-2">Ø {avgKalorien} kcal/Tag (7 Tage)</p>
          </CardContent>
        </Card>

        {/* Protein heute */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Protein heute</CardTitle>
            <Utensils className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.round(proteinToday)}g
              {activeZiel && (
                <span className="text-sm font-normal text-muted-foreground">
                  {' '}
                  / {activeZiel.fields.taeglich_protein}g
                </span>
              )}
            </div>
            {activeZiel && (
              <Progress value={proteinZielProgress} className="mt-2" />
            )}
            <p className="text-xs text-muted-foreground mt-2">{mealsToday.length} Mahlzeiten</p>
          </CardContent>
        </Card>

        {/* Aktuelles Gewicht */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aktuelles Gewicht</CardTitle>
            <Scale className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {currentWeight ? `${currentWeight} kg` : 'Keine Daten'}
            </div>
            {weightChange !== null && (
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp
                  className={`w-4 h-4 ${weightChange >= 0 ? 'text-green-500' : 'text-red-500 rotate-180'}`}
                />
                <span className="text-xs text-muted-foreground">
                  {weightChange >= 0 ? '+' : ''}
                  {weightChange} kg
                </span>
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-2">
              {sortedKoerperdaten.length > 0
                ? format(parseISO(sortedKoerperdaten[0].fields.datum), 'dd.MM.yyyy', { locale: de })
                : 'Keine Messungen'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Gewichtsverlauf */}
        <Card>
          <CardHeader>
            <CardTitle>Gewichtsverlauf (30 Tage)</CardTitle>
            <CardDescription>Deine Körperdaten im Zeitverlauf</CardDescription>
          </CardHeader>
          <CardContent>
            {gewichtsData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={gewichtsData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="datum" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="gewicht" stroke="#8884d8" name="Gewicht (kg)" />
                  {gewichtsData.some((d) => d.kfa !== null) && (
                    <Line type="monotone" dataKey="kfa" stroke="#82ca9d" name="KFA (%)" />
                  )}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                Keine Gewichtsdaten vorhanden
              </div>
            )}
          </CardContent>
        </Card>

        {/* Trainingstypen */}
        <Card>
          <CardHeader>
            <CardTitle>Trainingstypen (30 Tage)</CardTitle>
            <CardDescription>Verteilung deiner Workouts</CardDescription>
          </CardHeader>
          <CardContent>
            {trainingstypenData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={trainingstypenData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: ${entry.value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {trainingstypenData.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                Keine Workout-Daten vorhanden
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top 5 Übungen */}
        <Card>
          <CardHeader>
            <CardTitle>Top 5 Übungen (Volumen)</CardTitle>
            <CardDescription>Gewicht × Wiederholungen gesamt</CardDescription>
          </CardHeader>
          <CardContent>
            {topUebungenData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={topUebungenData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={100} />
                  <Tooltip />
                  <Bar dataKey="volume" fill="#8884d8" name="Volumen (kg)" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                Keine Übungsdaten vorhanden
              </div>
            )}
          </CardContent>
        </Card>

        {/* Makronährstoffe heute */}
        <Card>
          <CardHeader>
            <CardTitle>Makronährstoffe heute</CardTitle>
            <CardDescription>Verteilung deiner Nährstoffe</CardDescription>
          </CardHeader>
          <CardContent>
            {makrosData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={makrosData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: ${entry.value}g`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {makrosData.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                Keine Mahlzeiten heute erfasst
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Letzte Workouts */}
        <Card>
          <CardHeader>
            <CardTitle>Letzte Workouts</CardTitle>
            <CardDescription>Deine neuesten Trainingseinheiten</CardDescription>
          </CardHeader>
          <CardContent>
            {workoutsLast7Days.length > 0 ? (
              <div className="space-y-4">
                {workoutsLast7Days.slice(0, 5).map((workout) => (
                  <div key={workout.record_id} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{TRAININGSTYP_LABELS[workout.fields.typ]}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(parseISO(workout.fields.datum), 'dd.MM.yyyy', { locale: de })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">
                        <Clock className="w-3 h-3 mr-1" />
                        {workout.fields.dauer_minuten} min
                      </Badge>
                      <Badge
                        variant={
                          workout.fields.stimmung === 'brutal'
                            ? 'default'
                            : workout.fields.stimmung === 'gut'
                            ? 'secondary'
                            : 'outline'
                        }
                      >
                        {STIMMUNG_LABELS[workout.fields.stimmung]}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-4">Keine Workouts in den letzten 7 Tagen</p>
            )}
          </CardContent>
        </Card>

        {/* Letzte Mahlzeiten */}
        <Card>
          <CardHeader>
            <CardTitle>Letzte Mahlzeiten</CardTitle>
            <CardDescription>Deine neuesten Einträge</CardDescription>
          </CardHeader>
          <CardContent>
            {mealsToday.length > 0 ? (
              <div className="space-y-4">
                {mealsToday.slice(0, 5).map((meal) => (
                  <div key={meal.record_id} className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{MAHLZEIT_TYP_LABELS[meal.fields.mahlzeit_typ]}</p>
                      <p className="text-sm text-muted-foreground truncate">{meal.fields.beschreibung}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">
                        <Flame className="w-3 h-3 mr-1" />
                        {meal.fields.kalorien} kcal
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-4">Keine Mahlzeiten heute erfasst</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
