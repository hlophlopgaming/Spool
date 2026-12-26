extends Marker2D
## Снимите флажок, чтобы положение задавалось анимацией. Координаты локальны для Character.
@export var use_own_position := false
## При нуле локальные углы костей задаются вручную, при единице работает IK.
@export_range(0.0,1.0,0.01) var influence := 1.0
@export_enum("Влево:-1","Вправо:1") var bend := 1
@export var allow_stretch := false
